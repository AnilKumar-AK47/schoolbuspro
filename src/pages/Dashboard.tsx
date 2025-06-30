import React from 'react';
import { Users, MapPin, Bus, CreditCard, TrendingUp, AlertCircle } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { useAuthContext } from '../components/Auth/AuthContext';
import { calculateDistanceBasedFee } from '../lib/utils';
import { Link } from 'react-router-dom';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@radix-ui/react-select';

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
    studentsError,
    routesError,
    busesError,
    paymentsError,
    branchesError
  } = useDatabase();
  const { profile } = useAuthContext();

  // Move useState before conditional return
  const [revenueView, setRevenueView] = React.useState<'monthly' | 'yearly'>('monthly');

  // Log errors for debugging
  React.useEffect(() => {
    if (studentsError) console.error('Students query error:', studentsError);
    if (routesError) console.error('Routes query error:', routesError);
    if (busesError) console.error('Buses query error:', busesError);
    if (paymentsError) console.error('Payments query error:', paymentsError);
    if (branchesError) console.error('Branches query error:', branchesError);
  }, [studentsError, routesError, busesError, paymentsError, branchesError]);

  // Show error state if any query failed
  if (studentsError || routesError || busesError || paymentsError || branchesError) {
    return (
      <div className="space-y-6">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-red-800 mb-2">Data Loading Error</h2>
          <p className="text-red-600 mb-4">There was an error loading the dashboard data. Please check the console for details.</p>
          <div className="space-y-2 text-sm text-red-600">
            {studentsError && <p>• Students: {studentsError.message}</p>}
            {routesError && <p>• Routes: {routesError.message}</p>}
            {busesError && <p>• Buses: {busesError.message}</p>}
            {paymentsError && <p>• Payments: {paymentsError.message}</p>}
            {branchesError && <p>• Branches: {branchesError.message}</p>}
          </div>
          <button 
            onClick={() => window.location.reload()} 
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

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

  return (
    <div className="space-y-6">
      {/* Debug Section - Remove after fixing */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-yellow-800 mb-2">Debug Info</h3>
        <div className="text-xs text-yellow-700 space-y-1">
          <p>Profile: {profile ? `${profile.fullName} (${profile.role})` : 'Not loaded'}</p>
          <p>Students: {students.length} (Loading: {studentsLoading ? 'Yes' : 'No'})</p>
          <p>Routes: {routes.length} (Loading: {routesLoading ? 'Yes' : 'No'})</p>
          <p>Buses: {buses.length} (Loading: {busesLoading ? 'Yes' : 'No'})</p>
          <p>Payments: {payments.length} (Loading: {paymentsLoading ? 'Yes' : 'No'})</p>
          <p>Branches: {branches.length} (Loading: {branchesLoading ? 'Yes' : 'No'})</p>
        </div>
      </div>

      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-500 to-purple-600 rounded-xl p-6 text-white">
        <h1 className="text-2xl font-bold">Welcome back, {profile?.fullName || 'User'}!</h1>
        <p className="text-primary-100 mt-1">
          Here's what's happening with your school bus system today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Payments */}
        <div className="card">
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

        {/* Pending Payments */}
        <div className="card">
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

      <Link to="/admin/fee-slabs">Manage Fee Slabs</Link>
    </div>
  );
};

export default Dashboard;
