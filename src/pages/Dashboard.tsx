
import React from 'react';
import { Users, MapPin, Bus, CreditCard, TrendingUp, AlertCircle } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { useAuthContext } from '../components/Auth/AuthContext';

const Dashboard: React.FC = () => {
  const { students, routes, buses, payments, branches } = useDatabase();
  const { profile } = useAuthContext();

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

  const pendingStudents = students.filter(student => student.pendingBalance > 0);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-500 to-purple-600 rounded-xl p-6 text-white">
        <h1 className="text-2xl font-bold">Welcome back, {profile?.full_name || 'User'}!</h1>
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
        <StatCard
          title="Monthly Revenue"
          value={`₹${monthlyRevenue.toLocaleString()}`}
          icon={CreditCard}
          color="bg-warning-500"
        />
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
            {pendingStudents.slice(0, 5).map((student) => (
              <div key={student.id} className="flex items-center justify-between p-3 bg-warning-50 rounded-lg">
                <div>
                  <p className="font-medium text-claude-900">{student.fullName}</p>
                  <p className="text-sm text-claude-500">Student ID: {student.studentId}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-warning-600">₹{student.pendingBalance}</p>
                  <p className="text-xs text-claude-500">Overdue</p>
                </div>
              </div>
            ))}
            {pendingStudents.length === 0 && (
              <p className="text-claude-500 text-center py-4">No pending payments</p>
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
    </div>
  );
};

export default Dashboard;
