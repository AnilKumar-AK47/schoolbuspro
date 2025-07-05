import React from 'react';
import { Users, MapPin, Bus, CreditCard, TrendingUp, AlertCircle } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { useAuthContext } from '../components/Auth/AuthContext';
import { calculateDistanceBasedFee } from '../lib/utils';
import { Link } from 'react-router-dom';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../components/ui/select';
import { Pie, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip as ChartTooltip,
  Legend as ChartLegend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title as ChartTitle,
} from 'chart.js';
import type { ChartOptions } from 'chart.js';
import DataTable from '../components/ui/DataTable';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '../components/ui/dropdown-menu';
import { Skeleton } from '../components/ui/skeleton';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';

ChartJS.register(ArcElement, ChartTooltip, ChartLegend, CategoryScale, LinearScale, BarElement, ChartTitle);

// Define the period type
type Period = 'today' | 'week' | 'month' | 'year';

// Helper to format date as YYYY-MM-DD in local time
function formatDateLocalYYYYMMDD(date: Date) {
  return (
    date.getFullYear() +
    '-' +
    String(date.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(date.getDate()).padStart(2, '0')
  );
}

// Helper to compare two dates as the same local day
function isSameLocalDay(dateA: Date, dateB: Date) {
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

const Dashboard: React.FC = () => {
  const { 
    students, 
    routes, 
    buses, 
    payments, 
    branches, 
    studentsLoading, 
    paymentsLoading,
    routesLoading,
    busesLoading,
    branchesLoading,
  } = useDatabase();
  const { profile } = useAuthContext();

  // Move useState before conditional return
  const [revenueView, setRevenueView] = React.useState<'monthly' | 'yearly'>('yearly');
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>('all');
  const [revenuePeriod, setRevenuePeriod] = React.useState<Period>('today');
  const [customDate, setCustomDate] = React.useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = React.useState(false);
  const [calendarRefresh, setCalendarRefresh] = React.useState(0);

  // 1. Add state for both tooltips
  const [pieTooltip, setPieTooltip] = React.useState<{
    display: boolean;
    x: number;
    y: number;
    label: string;
    value: string | number;
    color: string;
  } | null>(null);
  const [revenueTooltip, setRevenueTooltip] = React.useState<{
    display: boolean;
    x: number;
    y: number;
    label: string;
    value: string | number;
    color: string;
  } | null>(null);
  const [mousePosition, setMousePosition] = React.useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // 2. External tooltip handlers
  const pieExternalTooltip = (context) => {
    const { chart, tooltip } = context;
    if (!tooltip || !chart) return;
    if (tooltip.opacity === 0) {
      setPieTooltip(null);
      return;
    }
    const dataPoint = tooltip.dataPoints?.[0];
    if (dataPoint) {
      if (isSuperAdmin) {
        // Find branch name (no need to strip since we only show branch names now)
        const branchName = dataPoint.label;
        // Find branchData for this branch
        const branch = branches.find(b => b.name === branchName);
        const branchStudents = filteredStudents.filter(s => s.branchId === branch?.id);
        const active = branchStudents.filter(s => s.status === 'active').length;
        const inactive = branchStudents.filter(s => s.status === 'inactive').length;
        setPieTooltip({
          display: true,
          x: mousePosition.x,
          y: mousePosition.y,
          label: branchName,
          value: `Active: ${active}, Inactive: ${inactive}`,
          color: dataPoint.element.options.backgroundColor,
        });
      } else {
        setPieTooltip({
          display: true,
          x: mousePosition.x,
          y: mousePosition.y,
          label: dataPoint.label,
          value: dataPoint.raw,
          color: dataPoint.element.options.backgroundColor,
        });
      }
    }
  };
  const revenueExternalTooltip = (context) => {
    const { chart, tooltip } = context;
    if (!tooltip || !chart) return;
    if (tooltip.opacity === 0) {
      setRevenueTooltip(null);
      return;
    }
    const dataPoint = tooltip.dataPoints?.[0];
    if (dataPoint) {
      setRevenueTooltip({
        display: true,
        x: mousePosition.x,
        y: mousePosition.y,
        label: dataPoint.label,
        value: dataPoint.raw,
        color: dataPoint.element.options.backgroundColor,
      });
    }
  };

  // Mouse move handler for tooltip positioning
  const handleMouseMove = (event: React.MouseEvent) => {
    setMousePosition({ x: event.clientX, y: event.clientY });
  };

  // Calculate dashboard stats from real data
  const totalStudents = students.filter(student => student.status === 'active').length;
  const activeRoutes = routes.filter(route => route.status === 'active').length;
  const totalBuses = buses.length;
  
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const monthlyRevenue = payments
    .filter(payment => {
      const paymentDate = new Date(payment.paymentDate);
      return paymentDate.getMonth() === currentMonth && 
             paymentDate.getFullYear() === currentYear &&
             payment.status === 'completed';
    })
    .reduce((sum, payment) => sum + payment.amount, 0);

  const yearlyRevenue = payments
    .filter(payment => {
      const paymentDate = new Date(payment.paymentDate);
      return paymentDate.getFullYear() === currentYear && payment.status === 'completed';
    })
    .reduce((sum, payment) => sum + payment.amount, 0);

  const totalRevenue = students.filter(s => s.status === 'active').reduce((sum, s) => {
    let annualFee = s.annualFee;
    if (s.distanceFromEndpoint && s.distanceFromEndpoint > 0) {
      annualFee = calculateDistanceBasedFee(s.distanceFromEndpoint);
    }
    return sum + annualFee;
  }, 0);

  const StatCard: React.FC<{
    title: string;
    value: string | number;
    icon: React.ElementType;
    color: string;
    change?: string;
  }> = ({ title, value, icon: Icon, color, change }) => (
    <div className="card">
      <div className="flex items-center">
        <div className={`flex-shrink-0 p-3 rounded-lg ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <div className="ml-4 flex-1">
          <p className="text-sm font-medium text-claude-600">{title}</p>
          <p className="text-2xl font-semibold text-claude-900">{value}</p>
          {change && (
            <p className="text-sm text-success-600 flex items-center mt-1">
              <TrendingUp className="h-3 w-3 mr-1" />
              {change}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  // Skeleton components
  const StatCardSkeleton: React.FC = () => (
    <div className="card">
      <div className="flex items-center">
        <Skeleton className="h-12 w-12 rounded-lg" style={{ backgroundColor: '#dbeafe' }} />
        <div className="ml-4 flex-1">
          <Skeleton className="h-4 w-20 mb-2" style={{ backgroundColor: '#dbeafe' }} />
          <Skeleton className="h-8 w-16" style={{ backgroundColor: '#dbeafe' }} />
        </div>
      </div>
    </div>
  );

  const ChartSkeleton: React.FC = () => (
    <div className="card p-4 flex flex-col items-center justify-center">
      <Skeleton className="h-6 w-32 mb-4" style={{ backgroundColor: '#dbeafe' }} />
      <Skeleton className="h-48 w-48 rounded-full" style={{ backgroundColor: '#dbeafe' }} />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 mt-4 w-full">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="flex items-center min-w-[120px]">
            <Skeleton className="w-4 h-4 rounded mr-2" style={{ backgroundColor: '#dbeafe' }} />
            <Skeleton className="h-3 w-16" style={{ backgroundColor: '#dbeafe' }} />
          </div>
        ))}
      </div>
    </div>
  );

  const BarChartSkeleton: React.FC = () => (
    <div className="card p-4 mt-6">
      <div className="flex gap-2 items-center mb-2">
        <Skeleton className="w-24 h-8 rounded" style={{ backgroundColor: '#dbeafe' }} />
        <Skeleton className="w-32 h-8 rounded" style={{ backgroundColor: '#dbeafe' }} />
        <Skeleton className="w-36 h-8 rounded" style={{ backgroundColor: '#dbeafe' }} />
      </div>
      <Skeleton className="h-64 w-full" style={{ backgroundColor: '#dbeafe' }} />
    </div>
  );

  const PaymentCardSkeleton: React.FC = () => (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <Skeleton className="h-6 w-32" style={{ backgroundColor: '#dbeafe' }} />
        <Skeleton className="h-4 w-16" style={{ backgroundColor: '#dbeafe' }} />
      </div>
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center justify-between p-3 bg-claude-50 rounded-lg">
            <div>
              <Skeleton className="h-4 w-24 mb-1" style={{ backgroundColor: '#dbeafe' }} />
              <Skeleton className="h-3 w-32" style={{ backgroundColor: '#dbeafe' }} />
            </div>
            <div className="text-right">
              <Skeleton className="h-4 w-16 mb-1" style={{ backgroundColor: '#dbeafe' }} />
              <Skeleton className="h-3 w-12" style={{ backgroundColor: '#dbeafe' }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const BranchSelectorSkeleton: React.FC = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-2 items-center">
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-16" style={{ backgroundColor: '#dbeafe' }} />
        <Skeleton className="w-48 h-8 rounded" style={{ backgroundColor: '#dbeafe' }} />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-16" style={{ backgroundColor: '#dbeafe' }} />
        <Skeleton className="w-48 h-8 rounded" style={{ backgroundColor: '#dbeafe' }} />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-16 invisible md:visible" style={{ backgroundColor: '#dbeafe' }} />
        <Skeleton className="w-8 h-8 rounded" style={{ backgroundColor: '#dbeafe' }} />
      </div>
    </div>
  );

  const recentPayments = payments
    .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime())
    .slice(0, 5);

  // Filter students with pending balance > 0
  const pendingStudents = students.filter(student => {
    // Calculate annual fee
    let annualFee = student.annualFee;
    if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
      annualFee = calculateDistanceBasedFee(student.distanceFromEndpoint);
    }
    
    // Calculate actual pending balance as annualFee - totalPaid
    const calculatedPendingBalance = Math.max(annualFee - (student.totalPaid || 0), 0);
    
    return calculatedPendingBalance > 0;
  }).map(student => {
    // Calculate annual fee for display
    let annualFee = student.annualFee;
    if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
      annualFee = calculateDistanceBasedFee(student.distanceFromEndpoint);
    }
    
    // Return student with calculated pending balance
    return {
      ...student,
      calculatedPendingBalance: Math.max(annualFee - (student.totalPaid || 0), 0)
    };
  });

  // Role-based data filtering
  const isSuperAdmin = profile?.role === 'super_admin';
  const isAdmin = profile?.role === 'admin';
  const isBranchManager = profile?.role === 'branch_manager';
  const isAdminOrSuper = isSuperAdmin || isAdmin;
  const isAdminOrSuperOrBranchManager = isAdminOrSuper || isBranchManager;

  // Branch options for admin and branch managers
  const branchOptions = isAdminOrSuper 
    ? [{ id: 'all', name: 'All Branches' }, ...branches] 
    : isBranchManager 
      ? branches.filter(b => b.id === profile?.branchId)
      : [];

  // Set default branch for branch managers
  React.useEffect(() => {
    if (isBranchManager && profile?.branchId && selectedBranchId === 'all') {
      setSelectedBranchId(profile.branchId);
    }
  }, [isBranchManager, profile?.branchId, selectedBranchId]);

  // Filtered students/payments by branch (for admin and branch manager branch selection)
  const filteredStudents = isAdminOrSuperOrBranchManager && selectedBranchId !== 'all'
    ? students.filter(s => s.branchId === selectedBranchId)
    : students;
  const filteredPayments = isAdminOrSuperOrBranchManager && selectedBranchId !== 'all'
    ? payments.filter(p => {
        const student = students.find(s => s.id === p.studentId);
        return student && student.branchId === selectedBranchId;
      })
    : payments;

  // Branch-specific revenue calculations
  const branchTotalRevenue = filteredStudents.filter(s => s.status === 'active').reduce((sum, s) => {
    let annualFee = s.annualFee;
    if (s.distanceFromEndpoint && s.distanceFromEndpoint > 0) {
      annualFee = calculateDistanceBasedFee(s.distanceFromEndpoint);
    }
    return sum + annualFee;
  }, 0);

  const branchTotalPaid = filteredPayments.filter(p => p.status === 'completed').reduce((sum, p) => sum + p.amount, 0);

  const branchPendingBalance = Math.max(branchTotalRevenue - branchTotalPaid, 0);

  // Memoize dateToUse
  const dateToUse = React.useMemo(() => {
    if (revenuePeriod === 'today' && customDate) return customDate;
    return new Date();
  }, [revenuePeriod, customDate]);

  // After branches is defined, add:
  const branchColors = React.useMemo(() => {
    return branches.map((_, idx) => `hsl(${(idx * 360) / branches.length}, 70%, 55%)`);
  }, [branches]);

  // Calculate paid for the selected date (robust local day comparison)
  const paidForPeriod = React.useMemo(() => {
    const selectedDate = customDate || new Date();
    return filteredPayments
      .filter(p => {
        const paymentDate = new Date(p.paymentDate);
        return isSameLocalDay(paymentDate, selectedDate) && p.status === 'completed';
      })
      .reduce((sum, p) => sum + p.amount, 0);
  }, [filteredPayments, customDate]);

  // Calculate total paid so far (cumulative up to and including the selected date, local time)
  const totalPaidSoFar = React.useMemo(() => {
    return filteredPayments
      .filter(p => {
        const paymentDateStr = formatDateLocalYYYYMMDD(new Date(p.paymentDate));
        return paymentDateStr <= formatDateLocalYYYYMMDD(customDate || new Date()) && p.status === 'completed';
      })
      .reduce((sum, p) => sum + p.amount, 0);
  }, [filteredPayments, customDate]);

  const pending = Math.max(branchTotalRevenue - totalPaidSoFar, 0);

  

  // --- Pie Chart: Student Distribution ---
  let pieData, pieOptions;
  if (isAdminOrSuper) {
    // Students per branch with active/inactive breakdown
    const branchData = branches.map(branch => {
      const branchStudents = filteredStudents.filter(s => s.branchId === branch.id);
      const active = branchStudents.filter(s => s.status === 'active').length;
      const inactive = branchStudents.filter(s => s.status === 'inactive').length;
      return {
        branchName: branch.name,
        active,
        inactive,
        total: active + inactive
      };
    });

    // Only show active students in the pie chart
    const labels = [];
    const data = [];
    const colors = [];
    
    branchData.forEach((branch, idx) => {
      if (branch.active > 0) {
        labels.push(branch.branchName);
        data.push(branch.active);
        colors.push(branchColors[idx]);
      }
    });

    pieData = {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
      }],
    };
    pieOptions = {
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: false,
          external: pieExternalTooltip,
        }
      }
    };
  } else {
    // Students by status for branch manager
    const active = filteredStudents.filter(s => s.status === 'active').length;
    const inactive = filteredStudents.filter(s => s.status === 'inactive').length;
    pieData = {
      labels: ['Active', 'Inactive'],
      datasets: [{
        data: [active, inactive],
        backgroundColor: ['#22c55e', '#f43f5e'],
      }],
    };
    pieOptions = { plugins: { legend: { position: 'bottom' } } };
  }

  // --- Revenue Summary Cards ---
  const totalPaid = filteredPayments.filter(p => p.status === 'completed').reduce((sum, p) => sum + p.amount, 0);
  const pendingBalance = Math.max(totalRevenue - totalPaid, 0);

  // Calculate today's paid revenue
  const today = new Date();
  const todayPaid = filteredPayments.filter(p => {
    const d = new Date(p.paymentDate);
    return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate() && p.status === 'completed';
  }).reduce((sum, p) => sum + p.amount, 0);

  // --- Table: Per-branch Stats (admin) ---
  const branchStats = isAdminOrSuper ? branches.map(branch => {
    const branchStudents = students.filter(s => s.branchId === branch.id);
    const activeStudents = branchStudents.filter(s => s.status === 'active');
    const inactiveStudents = branchStudents.filter(s => s.status === 'inactive');
    const branchPayments = payments.filter(p => {
      const student = students.find(s => s.id === p.studentId);
      return student && student.branchId === branch.id && p.status === 'completed';
    });
    const annualExpected = activeStudents.reduce((sum, s) => sum + s.annualFee, 0);
    const totalRevenue = branchPayments.reduce((sum, p) => sum + p.amount, 0);
    const pending = activeStudents.reduce((sum, s) => {
      let annualFee = s.annualFee;
      if (s.distanceFromEndpoint && s.distanceFromEndpoint > 0) {
        annualFee = calculateDistanceBasedFee(s.distanceFromEndpoint);
      }
      return sum + Math.max(annualFee - (s.totalPaid || 0), 0);
    }, 0);
    return {
      branchName: branch.name,
      students: activeStudents.length,
      activeStudents: activeStudents.length,
      inactiveStudents: inactiveStudents.length,
      annualExpected,
      totalRevenue,
      pending,
    };
  }) : [];

  // Filters for branch summary table
  const [branchFilter, setBranchFilter] = React.useState('all');
  const [statusFilter, setStatusFilter] = React.useState('all');

  // Filtered branchStats
  const filteredBranchStats = branchStats.filter(stat => {
    let pass = true;
    if (branchFilter !== 'all' && stat.branchName !== branchFilter) pass = false;
    if (statusFilter === 'active' && stat.activeStudents === 0) pass = false;
    if (statusFilter === 'inactive' && stat.inactiveStudents === 0) pass = false;
    return pass;
  });

  // Add state for bar graph view and selected month/year
  const [barView, setBarView] = React.useState<'month' | 'year'>('month');
  const [barMonth, setBarMonth] = React.useState<number>(new Date().getMonth());
  const [barYear, setBarYear] = React.useState<number>(new Date().getFullYear());

  // Prepare bar chart data for month or year view
  // Move useMemo outside conditional to follow Rules of Hooks
  const daysInMonth = React.useMemo(() => {
    if (barView === 'month') {
      const numDays = new Date(barYear, barMonth + 1, 0).getDate();
      const days = [];
      for (let i = 1; i <= numDays; i++) {
        days.push(new Date(barYear, barMonth, i));
      }
      return days;
    }
    return [];
  }, [barView, barYear, barMonth]);

  const months = React.useMemo(() => {
    if (barView === 'year') {
      return Array.from({ length: 12 }).map((_, i) => new Date(barYear, i, 1));
    }
    return [];
  }, [barView, barYear]);

  let barData, barOptions;
  if (barView === 'month') {
    const paidByDay = daysInMonth.map(day => {
      return filteredPayments
        .filter(p => {
          const paymentDate = new Date(p.paymentDate);
          return isSameLocalDay(paymentDate, day) && p.status === 'completed';
        })
        .reduce((sum, p) => sum + p.amount, 0);
    });
    const cumulativePaidByDay = daysInMonth.map((day, idx) =>
      paidByDay.slice(0, idx + 1).reduce((sum, v) => sum + v, 0)
    );
    const pendingByDay = cumulativePaidByDay.map(cumPaid => Math.max(branchTotalRevenue - cumPaid, 0));

    barData = {
      labels: daysInMonth.map(d => d.getDate()),
      datasets: [
        {
          label: 'Paid',
          data: paidByDay,
          backgroundColor: '#22c55e',
        },
        {
          label: 'Pending',
          data: pendingByDay,
          backgroundColor: '#f59e42',
        },
      ],
    };
    barOptions = {
      responsive: true,
      plugins: {
        legend: { position: 'top' as const },
        title: { display: true, text: 'Day-wise Paid & Pending Amounts' },
        datalabels: { display: false },
      },
      scales: {
        x: { title: { display: true, text: 'Day' } },
        y: { title: { display: true, text: 'Amount (₹)' }, ticks: { display: false } },
      },
    };
  } else {
    // Year view: show 12 months
    const paidByMonth = months.map(monthDate => {
      return filteredPayments
        .filter(p => {
          const paymentDate = new Date(p.paymentDate);
          return paymentDate.getFullYear() === barYear && paymentDate.getMonth() === monthDate.getMonth() && p.status === 'completed';
        })
        .reduce((sum, p) => sum + p.amount, 0);
    });
    const cumulativePaidByMonth = months.map((_, idx) =>
      paidByMonth.slice(0, idx + 1).reduce((sum, v) => sum + v, 0)
    );
    const pendingByMonth = cumulativePaidByMonth.map(cumPaid => Math.max(branchTotalRevenue - cumPaid, 0));

    barData = {
      labels: months.map(m => m.toLocaleString('default', { month: 'short' })),
      datasets: [
        {
          label: 'Paid',
          data: paidByMonth,
          backgroundColor: '#22c55e',
        },
        {
          label: 'Pending',
          data: pendingByMonth,
          backgroundColor: '#f59e42',
        },
      ],
    };
    barOptions = {
      responsive: true,
      plugins: {
        legend: { position: 'top' as const },
        title: { display: true, text: 'Month-wise Paid & Pending Amounts' },
        datalabels: { display: false },
      },
      scales: {
        x: { title: { display: true, text: 'Month' } },
        y: { title: { display: true, text: 'Amount (₹)' }, ticks: { display: false } },
      },
    };
  }

  const recentPaymentsRef = React.useRef<HTMLDivElement>(null);
  const pendingPaymentsRef = React.useRef<HTMLDivElement>(null);
  const [cardMinHeight, setCardMinHeight] = React.useState<number | undefined>(undefined);

  React.useEffect(() => {
    if (recentPaymentsRef.current && pendingPaymentsRef.current) {
      const recentHeight = recentPaymentsRef.current.offsetHeight;
      const pendingHeight = pendingPaymentsRef.current.offsetHeight;
      const maxHeight = Math.max(recentHeight, pendingHeight);
      setCardMinHeight(maxHeight);
    }
  }, [recentPayments.length, pendingStudents.length, paymentsLoading, studentsLoading]);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-500 to-purple-600 rounded-xl p-6 text-white">
        <h1 className="text-2xl font-bold">Welcome back, {profile?.fullName || 'User'}!</h1>
        <p className="text-primary-100 mt-1">
          Here's what's happening with your school bus system today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {studentsLoading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              title="Total Students"
              value={totalStudents}
              icon={Users}
              color="bg-primary-500"
            />
            <StatCard
              title="Active Routes"
              value={activeRoutes}
              icon={MapPin}
              color="bg-success-500"
            />
            <StatCard
              title="Total Buses"
              value={totalBuses}
              icon={Bus}
              color="bg-purple-500"
            />
            <div className="card relative">
              <div className="absolute top-2 right-3 z-10">
                <Select value={revenueView} onValueChange={v => setRevenueView(v as 'monthly' | 'yearly')}>
                  <SelectTrigger className="h-4 w-14 text-[9px] px-0 py-0 bg-transparent border-none shadow-none focus:ring-0 focus:outline-none font-bold text-black">
                    <SelectValue className="font-bold text-black" />
                  </SelectTrigger>
                  <SelectContent className="text-[9px] min-w-[3.5rem] bg-[#f5f5f5] border-none shadow-none">
                    <SelectItem value="monthly" className="text-[9px] font-bold text-black bg-transparent">Monthly</SelectItem>
                    <SelectItem value="yearly" className="text-[9px] font-bold text-black bg-transparent">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-start">
                <div className="flex-shrink-0 p-3 rounded-lg bg-warning-500">
                  <CreditCard className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4 flex-1 text-left">
                  <p className="text-xs font-medium text-claude-600 mb-1">
                    {revenueView === 'monthly' ? 'Monthly Revenue' : 'Yearly Revenue'}
                  </p>
                  <p className="text-2xl font-semibold text-claude-900">
                    ₹{(revenueView === 'monthly' ? monthlyRevenue : yearlyRevenue).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Branch Selector for Admin and Branch Managers using Radix Select */}
      {isAdminOrSuperOrBranchManager && (
        branchesLoading ? (
          <BranchSelectorSkeleton />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-2 items-center">
            <div className="flex items-center gap-2">
              <label htmlFor="branch-select" className="font-semibold">Branch:</label>
              <Select value={selectedBranchId} onValueChange={setSelectedBranchId}>
                <SelectTrigger className="w-48 h-8 text-black bg-[#cffafe]">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent className="max-h-40">
                  {branchOptions.map(b => (
                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="period-select" className="font-semibold">Period:</label>
              <Select value={revenuePeriod} onValueChange={v => {
                setRevenuePeriod(v as Period);
                setCustomDate(null);
              }}>
                <SelectTrigger className="w-48 h-8 text-black bg-[#cffafe]">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="year">This Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <label className="font-semibold invisible md:visible">Date:</label>
              <div className="relative">
                <button
                  className="ml-1 p-1 rounded hover:bg-gray-100 border border-gray-200"
                  title="Pick a date"
                  onClick={() => setShowDatePicker(v => !v)}
                  type="button"
                >
                  <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </button>
                {showDatePicker && (
                  <div className="absolute right-0 top-full mt-1 z-50 bg-white rounded shadow-lg p-1 w-[200px]">
                    <LocalizationProvider dateAdapter={AdapterDateFns}>
                      <DatePicker
                        value={customDate || new Date()}
                        onChange={date => {
                          setCustomDate(date ?? null);
                          setRevenuePeriod('today');
                          setShowDatePicker(false);
                          setCalendarRefresh(r => r + 1);
                        }}
                        maxDate={new Date()}
                        slotProps={{
                          textField: { size: 'small', variant: 'standard', fullWidth: true, sx: { fontSize: 12 } },
                          popper: { placement: 'bottom-end', sx: { zIndex: 1300 } },
                        }}
                        openTo="day"
                        disableFuture
                        open
                        onClose={() => setShowDatePicker(false)}
                        sx={{ fontSize: 12, minWidth: 180 }}
                      />
                    </LocalizationProvider>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}

      {/* Revenue Summary + Pie Charts in Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {studentsLoading || paymentsLoading ? (
          <>
            <ChartSkeleton />
            <ChartSkeleton />
            <ChartSkeleton />
          </>
        ) : (
          <>
            {/* Main Revenue Summary Card */}
            <div className="card p-4 flex flex-col h-full items-center justify-center">
              <h2 className="text-lg font-semibold mb-4 w-full text-center">Revenue Summary</h2>
              <div className="grid grid-cols-1 gap-4 w-full">
                {/* Today Revenue (Paid) card */}
                <div className="p-4 flex flex-col items-center bg-blue-50 shadow rounded-xl">
                  <span className="text-xs text-gray-500 mb-1">
                    {isSameLocalDay(customDate || new Date(), new Date())
                      ? 'Today Revenue (Paid)'
                      : `Revenue (Paid) for ${(customDate || new Date()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`}
                  </span>
                  <span className="text-2xl font-bold text-blue-700">₹{paidForPeriod.toLocaleString()}</span>
                </div>
                <div className="p-4 flex flex-col items-center bg-white shadow rounded-xl">
                  <div className="grid grid-cols-2 gap-2 w-full items-center justify-center">
                    <div className="flex flex-col items-center">
                      <span className="text-xs text-gray-500 mb-1">Total Revenue (Expected)</span>
                      <span className="text-xl font-bold text-primary-700">₹{branchTotalRevenue.toLocaleString()}</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-xs text-gray-500 mb-1">Collection Rate</span>
                      <span className="text-l font-bold text-success-600">
                        {branchTotalRevenue > 0 ? `${((totalPaidSoFar / branchTotalRevenue) * 100).toFixed(1)}%` : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="p-4 flex flex-col items-center bg-white shadow rounded-xl">
                  <span className="text-xs text-gray-500 mb-1">Total Revenue (Paid)</span>
                  <span className="text-2xl font-bold text-success-600">₹{totalPaidSoFar.toLocaleString()}</span>
                </div>
                <div className="p-4 flex flex-col items-center bg-white shadow rounded-xl">
                  <span className="text-xs text-gray-500 mb-1">Pending Balance</span>
                  <span className="text-2xl font-bold text-warning-600">₹{pending.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Student Distribution Pie/Doughnut */}
            <div className="flex-1 card p-4 flex flex-col items-center justify-center shadow-lg rounded-xl max-w-md mx-auto" style={{ background: '#f0f6ff' }}>
              <div className="w-full flex items-center mb-4" style={{ minHeight: 40 }}>
                <h2 className="text-lg font-semibold text-left text-black tracking-wide w-full flex items-center" style={{ minHeight: 32 }}>
                  {isAdminOrSuper ? 'Student Distribution by Branch & Status' : 'Student Status Distribution'}
                </h2>
              </div>
              <div 
                style={{ position: 'relative', width: 320, height: 320 }}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setMousePosition({ 
                    x: e.clientX - rect.left, 
                    y: e.clientY - rect.top 
                  });
                }}
              >
                <Doughnut
                  data={pieData}
                  options={{
                    ...pieOptions,
                    plugins: {
                      ...pieOptions.plugins,
                      tooltip: {
                        enabled: false,
                        external: pieExternalTooltip,
                      },
                    },
                  }}
                  style={{ maxWidth: 320, maxHeight: 320 }}
                />
                {pieTooltip && pieTooltip.display && (
                  <div
                    style={{
                      position: 'absolute',
                      left: mousePosition.x + 10,
                      top: mousePosition.y - 30,
                      background: 'white',
                      color: 'black',
                      border: `1px solid ${pieTooltip.color}`,
                      borderRadius: 4,
                      padding: '2px 8px',
                      pointerEvents: 'none',
                      zIndex: 10,
                      boxShadow: '0 1px 4px rgba(0,0,0,0.10)',
                      minWidth: 50,
                      fontSize: 11,
                      lineHeight: 1.2,
                      textAlign: 'center',
                      maxWidth: 90
                    }}
                  >
                    <div style={{ fontWeight: 500, color: pieTooltip.color, fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{pieTooltip.label}</div>
                    <div style={{ fontSize: 10 }}> {pieTooltip.value}</div>
                  </div>
                )}
                {/* Centered count overlay */}
                {isAdminOrSuper ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-3xl font-bold text-primary-700">
                      {filteredStudents.filter(s => s.status === 'active').length}
                    </span>
                    <span className="text-xs font-semibold text-gray-500 leading-none">
                      Enrolled
                    </span>
                  </div>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-y-0">
                    <span className="text-xl font-extrabold text-primary-700 leading-none">
                      {filteredStudents.length}
                    </span>
                    <span className="text-base font-semibold text-gray-500 leading-none">
                      Total
                    </span>
                  </div>
                )}
              </div>
              {/* Custom multi-column legend with full branch names and correct colors */}
              {isAdminOrSuper ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 mt-4 w-full">
                  {branches.map((branch, idx) => (
                    <div key={branch.id} className="flex items-center min-w-[120px]">
                      <span
                        className="inline-block w-4 h-4 rounded mr-2"
                        style={{ backgroundColor: branchColors[idx] }}
                      />
                      <span className="text-xs text-black" title={branch.name} style={{ fontSize: '11px', lineHeight: '1.1' }}>
                        {branch.name}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Revenue Breakdown Pie Chart */}
            <div className="flex-1 card p-4 flex flex-col items-center justify-center shadow-lg rounded-xl max-w-md mx-auto" style={{ background: '#fff7ed' }}>
              <div className="w-full flex items-center mb-4" style={{ minHeight: 32 }}>
                <h2 className="text-lg font-semibold text-left text-black tracking-wide w-full">Revenue Breakdown</h2>
              </div>
              <div 
                style={{ position: 'relative', width: 220, height: 220 }}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setMousePosition({ 
                    x: e.clientX - rect.left, 
                    y: e.clientY - rect.top 
                  });
                }}
              >
                <Pie
                  data={{
                labels: ['Expected Revenue', 'Today Revenue', 'Overall Pending'],
                datasets: [{
                      data: [branchTotalRevenue, paidForPeriod, pending],
                backgroundColor: ['#1d4ed8', '#22c55e', '#f59e42'],
                }],
                  }}
                  options={{
                plugins: {
                  legend: { display: false },
                  tooltip: {
                        enabled: false,
                        external: revenueExternalTooltip,
                      },
                    },
                  }}
                  style={{ maxWidth: 220, maxHeight: 220 }}
                />
                {revenueTooltip && revenueTooltip.display && (
                  <div
                    style={{
                      position: 'absolute',
                      left: mousePosition.x + 10,
                      top: mousePosition.y - 30,
                      background: 'white',
                      color: 'black',
                      border: `1px solid ${revenueTooltip.color}`,
                      borderRadius: 4,
                      padding: '2px 8px',
                      pointerEvents: 'none',
                      zIndex: 10,
                      boxShadow: '0 1px 4px rgba(0,0,0,0.10)',
                      minWidth: 50,
                      fontSize: 11,
                      lineHeight: 1.2,
                      textAlign: 'center',
                      maxWidth: 90
                    }}
                  >
                    <div style={{ fontWeight: 500, color: revenueTooltip.color, fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{revenueTooltip.label}</div>
                    <div style={{ fontSize: 11 }}>Value: {revenueTooltip.value}</div>
                  </div>
                )}
              </div>
              {/* Three values in a row, normal font, black color, left-aligned labels */}
              <div className="grid grid-cols-3 gap-2 items-center mt-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center">
                  <span className="text-xs font-normal text-black">Expected Revenue</span>
                  <span className="text-sm font-bold" style={{ color: '#1d4ed8' }}>₹{branchTotalRevenue.toLocaleString()}</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-xs font-normal text-black">Today Revenue</span>
                  <span className="text-sm font-bold" style={{ color: '#22c55e' }}>₹{paidForPeriod.toLocaleString()}</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-xs font-normal text-black">Overall Pending</span> 
                  <span className="text-sm font-bold" style={{ color: 'red' }}>₹{pending.toLocaleString()}</span>
                </div>
              </div>
              <span className="text-xs text-gray-400 mt-5 block text-center w-full">{dateToUse.toLocaleDateString('en-GB')}</span>
            </div>
          </>
        )}
      </div>

      {/* Day-wise Bar Chart */}
      {paymentsLoading ? (
        <BarChartSkeleton />
      ) : (
        <div className="card p-4 mt-6">
          {/* Bar graph controls */}
          <div className="flex gap-2 items-center mb-2">
            <Select value={barView} onValueChange={v => setBarView(v as 'month' | 'year')}>
              <SelectTrigger className="w-24 h-8 text-black bg-[#cffafe]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-32">
                <SelectItem value="month">Month</SelectItem>
                <SelectItem value="year">Year</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={barYear.toString()} onValueChange={v => setBarYear(Number(v))}>
              <SelectTrigger className="w-32 h-8 text-black bg-[#cffafe]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-48">
                {Array.from({ length: 5 }).map((_, i) => {
                  const y = new Date().getFullYear() - 2 + i;
                  return (
                    <SelectItem key={y} value={y.toString()}>
                      {y}{y === new Date().getFullYear() ? ' (Current)' : ''}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            
            {barView === 'month' && (
              <Select value={barMonth.toString()} onValueChange={v => setBarMonth(Number(v))}>
                <SelectTrigger className="w-36 h-8 text-black bg-[#cffafe]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-48">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <SelectItem key={i} value={i.toString()}>
                      {new Date(0, i).toLocaleString('default', { month: 'long' })}
                      {i === new Date().getMonth() && barYear === new Date().getFullYear() ? ' (Current)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <Bar data={barData} options={barOptions} height={'100px'}/>
        </div>
      )}

      {/* Side-by-side Recent and Pending Payments */}
      <div className="flex flex-col md:flex-row gap-6 w-full">
        {paymentsLoading ? (
          <>
            <div className="flex-1">
              <PaymentCardSkeleton />
            </div>
            <div className="flex-1">
              <PaymentCardSkeleton />
            </div>
          </>
        ) : (
          <>
            <div className="flex-1">
              <div
                className="card"
                ref={recentPaymentsRef}
                style={cardMinHeight ? { minHeight: cardMinHeight } : {}}
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-claude-900">Recent Payments</h2>
                  <a href="/payments" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                    View all
                  </a>
                </div>
                <div className="space-y-3">
                  {recentPayments.length > 0 ? (
                    recentPayments.map((payment) => (
                      <div key={payment.id} className="flex items-center justify-between p-3 bg-claude-50 rounded-lg">
                        <div>
                          <p className="font-medium text-claude-900">{payment.studentName}</p>
                          <p className="text-sm text-claude-500">
                            {new Date(payment.paymentDate).toLocaleDateString()} • {payment.paymentMethod}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-success-600">₹{payment.amount}</p>
                          <p className="text-xs text-claude-500 capitalize">{payment.status}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-claude-500 text-center py-4">No recent payments</p>
                  )}
                </div>
              </div>
            </div>
            <div className="flex-1">
              <div
                className="card"
                ref={pendingPaymentsRef}
                style={cardMinHeight ? { minHeight: cardMinHeight } : {}}
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-claude-900 flex items-center">
                    <AlertCircle className="h-5 w-5 text-warning-500 mr-2" />
                    Pending Payments
                  </h2>
                  <span className="bg-warning-100 text-warning-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                    {pendingStudents.length} students
                  </span>
                </div>
                <div className="space-y-3">
                  {studentsLoading ? (
                    <p className="text-claude-500 text-center py-4">Loading...</p>
                  ) : pendingStudents.length > 0 ? (
                    pendingStudents.slice(0, 5).map((student) => {
                      // Calculate annual fee for this student
                      let annualFee = student.annualFee;
                      if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
                        annualFee = calculateDistanceBasedFee(student.distanceFromEndpoint);
                      }
                      const calculatedPendingBalance = Math.max(annualFee - (student.totalPaid || 0), 0);
                      
                      return (
                        <div key={student.id} className="flex items-center justify-between p-3 bg-warning-50 rounded-lg">
                          <div>
                            <p className="font-medium text-claude-900">{student.fullName}</p>
                            <p className="text-sm text-claude-500">
                              Student ID: {student.studentId}
                              {student.assignedRouteId && ` • Route: ${routes.find(r => r.id === student.assignedRouteId)?.name || 'Unknown'}`}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-warning-600">
                              ₹{calculatedPendingBalance.toLocaleString()}
                            </p>
                            <p className="text-xs text-claude-500">Pending</p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-claude-500 text-center py-4">No pending payments</p>
                  )}
                  {pendingStudents.length > 5 && (
                    <a href="/students?filter=pending" className="block text-center text-primary-600 hover:text-primary-700 text-sm font-medium pt-2">
                      View all {pendingStudents.length} students with pending payments
                    </a>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Branch Summary Table */}
      {isAdminOrSuper && (
        <div className="mt-6">
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-1">Branch Performance Summary</h2>
                <p className="text-sm text-gray-600">Detailed breakdown of revenue and student distribution across all branches</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-xs text-gray-500">Active Branches: {branches.length}</span>
              </div>
            </div>
            
            {/* Filters - match students page style */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 items-center mb-4">
              {/* Branch filter */}
              <RadixSelect.Root value={branchFilter} onValueChange={setBranchFilter}>
                <RadixSelect.Trigger className="input-field flex items-center justify-between min-w-[80px] border rounded px-1 py-1 text-xs bg-white h-8" aria-label="Branch Filter">
                  <RadixSelect.Value placeholder="All Branches" />
                  <RadixSelect.Icon><ChevronDownIcon /></RadixSelect.Icon>
                </RadixSelect.Trigger>
                <RadixSelect.Portal>
                  <RadixSelect.Content className="z-50 bg-white rounded shadow-lg max-h-56 overflow-y-auto" position="popper" style={{ width: 'var(--radix-select-trigger-width)' }}>
                    <RadixSelect.Viewport>
                      <RadixSelect.Item value="all" className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center">
                        <RadixSelect.ItemText>All Branches</RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto"><CheckIcon /></RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                      {branches.map(branch => (
                        <RadixSelect.Item key={branch.id} value={branch.name} className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center">
                          <RadixSelect.ItemText>{branch.name}</RadixSelect.ItemText>
                          <RadixSelect.ItemIndicator className="ml-auto"><CheckIcon /></RadixSelect.ItemIndicator>
                        </RadixSelect.Item>
                      ))}
                    </RadixSelect.Viewport>
                  </RadixSelect.Content>
                </RadixSelect.Portal>
              </RadixSelect.Root>
              {/* Status filter */}
              <RadixSelect.Root value={statusFilter} onValueChange={setStatusFilter}>
                <RadixSelect.Trigger className="input-field flex items-center justify-between min-w-[80px] border rounded px-1 py-1 text-xs bg-white h-8" aria-label="Status Filter">
                  <RadixSelect.Value placeholder="All Statuses" />
                  <RadixSelect.Icon><ChevronDownIcon /></RadixSelect.Icon>
                </RadixSelect.Trigger>
                <RadixSelect.Portal>
                  <RadixSelect.Content className="z-50 bg-white rounded shadow-lg max-h-56 overflow-y-auto" position="popper" style={{ width: 'var(--radix-select-trigger-width)' }}>
                    <RadixSelect.Viewport>
                      <RadixSelect.Item value="all" className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center">
                        <RadixSelect.ItemText>All Statuses</RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto"><CheckIcon /></RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                      <RadixSelect.Item value="active" className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center">
                        <RadixSelect.ItemText>Active</RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto"><CheckIcon /></RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                      <RadixSelect.Item value="inactive" className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center">
                        <RadixSelect.ItemText>Inactive</RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto"><CheckIcon /></RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                    </RadixSelect.Viewport>
                  </RadixSelect.Content>
                </RadixSelect.Portal>
              </RadixSelect.Root>
            </div>

            {/* Table with overflow */}
            <div className="overflow-x-auto">
              <DataTable
                data={filteredBranchStats}
                columns={[
                  { 
                    key: 'branchName', 
                    header: 'Branch', 
                    sortable: true,
                    render: (value: unknown) => (
                      <span className="font-semibold text-gray-900">{value as string}</span>
                    )
                  },
                  { 
                    key: 'activeStudents', 
                    header: 'Active Students', 
                    sortable: true,
                    render: (value: unknown) => (
                      <span className="font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md">
                        {value as number}
                      </span>
                    )
                  },
                  { 
                    key: 'inactiveStudents', 
                    header: 'Inactive Students', 
                    sortable: true,
                    render: (value: unknown) => (
                      <span className="font-bold text-red-600 bg-red-50 px-2 py-1 rounded-md">
                        {value as number}
                      </span>
                    )
                  },
                  { 
                    key: 'annualExpected', 
                    header: 'Annual Expected (₹)', 
                    sortable: true, 
                    render: (value: unknown) => (
                      <span className="font-semibold text-purple-700 bg-purple-50 px-2 py-1 rounded-md">
                        ₹{(value as number).toLocaleString()}
                      </span>
                    )
                  },
                  { 
                    key: 'totalRevenue', 
                    header: 'Total Revenue (₹)', 
                    sortable: true, 
                    render: (value: unknown) => (
                      <span className="font-semibold text-green-700 bg-green-50 px-2 py-1 rounded-md">
                        ₹{(value as number).toLocaleString()}
                      </span>
                    )
                  },
                  { 
                    key: 'pending', 
                    header: 'Pending (₹)', 
                    sortable: true, 
                    render: (value: unknown) => (
                      <span className="font-semibold text-orange-700 bg-orange-50 px-2 py-1 rounded-md">
                        ₹{(value as number).toLocaleString()}
                      </span>
                    )
                  },
                ]}
                showPagination={false}
                showDownload={true}
                downloadFilename="branch-summary"
              />
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="card">
        <h2 className="text-lg font-semibold text-claude-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="/students"
            className="flex items-center p-4 border border-claude-200 rounded-lg hover:bg-claude-50 transition-colors"
          >
            <Users className="h-8 w-8 text-primary-500 mr-3" />
            <div>
              <p className="font-medium text-claude-900">Manage Students</p>
              <p className="text-sm text-claude-500">Add, edit, or view student profiles</p>
            </div>
          </a>
          <a
            href="/routes"
            className="flex items-center p-4 border border-claude-200 rounded-lg hover:bg-claude-50 transition-colors"
          >
            <MapPin className="h-8 w-8 text-success-500 mr-3" />
            <div>
              <p className="font-medium text-claude-900">Manage Routes</p>
              <p className="text-sm text-claude-500">Configure bus routes and pricing</p>
            </div>
          </a>
          <a
            href="/reports"
            className="flex items-center p-4 border border-claude-200 rounded-lg hover:bg-claude-50 transition-colors"
          >
            <CreditCard className="h-8 w-8 text-purple-500 mr-3" />
            <div>
              <p className="font-medium text-claude-900">Generate Reports</p>
              <p className="text-sm text-claude-500">Download payment and student reports</p>
            </div>
          </a>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
