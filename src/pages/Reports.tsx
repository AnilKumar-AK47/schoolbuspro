import React, { useState, useMemo } from 'react';
import { Download, FileText, Users, DollarSign, Calendar, Filter } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import CustomButton from '../components/ui/CustomButton';
import DataTable from '../components/ui/DataTable';
import { calculateDistanceBasedFee } from '../lib/utils';
import { Student } from '../types';

type MonthlyPlanReport = {
  studentId: string;
  studentName: string;
  month: string;
  routeName: string;
  annualFee: number;
  status: 'active' | 'inactive';
  studentStatus: string;
};

const Reports: React.FC = () => {
  const { students, routes, payments } = useDatabase();
  
  const [reportType, setReportType] = useState<'students' | 'payments' | 'financial' | 'monthly-plans'>('students');
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const [dateRange, setDateRange] = useState({
    from: firstDayOfMonth.toISOString().split('T')[0],
    to: today.toISOString().split('T')[0]
  });

  const studentReport = useMemo(() => {
    return students.map(student => {
      const route = routes.find(r => r.id === student.assignedRouteId);
      
      // Calculate annual fee
      let annualFee = student.annualFee;
      if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
        annualFee = calculateDistanceBasedFee(student.distanceFromEndpoint);
      }
      
      // Calculate pending as annualFee - totalPaid
      const pendingBalance = Math.max(annualFee - student.totalPaid, 0);
      
      return {
        studentId: student.studentId,
        fullName: student.fullName,
        email: student.email,
        routeName: route ? route.name : 'No Route',
        annualFee: annualFee,
        totalPaid: student.totalPaid,
        pendingBalance: pendingBalance,
        status: student.status,
      };
    });
  }, [students, routes]);

  const paymentReport = useMemo(() => {
    const filteredPayments = payments.filter(payment => {
      const paymentDate = new Date(payment.paymentDate);
      const fromDate = new Date(dateRange.from);
      // Set toDate to end of the day to include all of today
      const toDate = new Date(dateRange.to);
      toDate.setHours(23, 59, 59, 999);
      return paymentDate >= fromDate && paymentDate <= toDate;
    });

    return filteredPayments.map(payment => ({
      receiptNumber: payment.receiptNumber,
      transactionId: payment.transactionId,
      studentName: payment.studentName,
      amount: payment.amount,
      paymentDate: new Date(payment.paymentDate).toLocaleDateString(),
      paymentMethod: payment.paymentMethod,
      status: payment.status,
      description: payment.description || 'Payment',
    }));
  }, [payments, dateRange]);

  const financialSummary = useMemo(() => {
    const totalRevenue = payments
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);
    
    // Calculate total pending based on annual fees
    const pendingAmount = students.reduce((sum, s) => {
      let annualFee = s.annualFee;
      if (s.distanceFromEndpoint && s.distanceFromEndpoint > 0) {
        annualFee = calculateDistanceBasedFee(s.distanceFromEndpoint);
      }
      const pending = Math.max(annualFee - s.totalPaid, 0);
      return sum + pending;
    }, 0);
    
    // Calculate annual expected revenue
    const annualExpected = students
      .filter(s => s.assignedRouteId && s.status === 'active')
      .reduce((sum, s) => {
        let annualFee = s.annualFee;
        if (s.distanceFromEndpoint && s.distanceFromEndpoint > 0) {
          annualFee = calculateDistanceBasedFee(s.distanceFromEndpoint);
        }
        return sum + annualFee;
      }, 0);

    return {
      totalRevenue,
      pendingAmount,
      annualExpected,
      collectionRate: annualExpected > 0 ? (((totalRevenue / annualExpected) * 100).toFixed(1)) : '0',
    };
  }, [students, payments]);

  const monthlyPlansReport = useMemo(() => {
    const allPlans: MonthlyPlanReport[] = [];
    
    students.forEach(student => {
      const route = routes.find(r => r.id === student.assignedRouteId);
      const currentMonth = new Date().toISOString().substring(0, 7);
      
      // Calculate annual fee
      let annualFee = student.annualFee;
      if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
        annualFee = calculateDistanceBasedFee(student.distanceFromEndpoint);
      }
      
      allPlans.push({
        studentId: student.studentId,
        studentName: student.fullName,
        month: currentMonth,
        routeName: route?.name || 'No Route',
        annualFee: annualFee,
        status: student.status === 'active' ? 'active' : 'inactive',
        studentStatus: student.status,
      });
    });

    return allPlans.sort((a, b) => a.studentName.localeCompare(b.studentName));
  }, [students, routes]);

  const downloadCSV = <T extends Record<string, unknown>>(data: T[], filename: string) => {
    if (data.length === 0) {
      alert('No data to export');
      return;
    }

    const headers = Object.keys(data[0]) as (keyof T)[];
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          return typeof value === 'string' && value.includes(',') 
            ? `"${value}"` 
            : value;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadCurrentReport = () => {
    switch (reportType) {
      case 'students':
        downloadCSV(studentReport, 'students_report');
        break;
      case 'payments':
        downloadCSV(paymentReport, 'payments_report');
        break;
      case 'financial': {
        type FinancialData = {
          metric: string;
          value: string | number;
        };
        const financialData: FinancialData[] = [
          { metric: 'Total Revenue', value: financialSummary.totalRevenue },
          { metric: 'Pending Amount', value: financialSummary.pendingAmount },
          { metric: 'Annual Expected', value: financialSummary.annualExpected },
          { metric: 'Collection Rate (%)', value: financialSummary.collectionRate },
        ];
        downloadCSV(financialData, 'financial_summary');
        break;
      }
      case 'monthly-plans':
        downloadCSV(monthlyPlansReport, 'monthly_plans_report');
        break;
    }
  };

  const studentColumns = [
    { 
      key: 'studentId', 
      header: 'Student ID',
      render: (value: string) => (
        <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded-md">{value}</span>
      )
    },
    { 
      key: 'fullName', 
      header: 'Full Name',
      render: (value: string) => (
        <span className="font-medium text-gray-900">{value}</span>
      )
    },
    { 
      key: 'email', 
      header: 'Email',
      render: (value: string) => (
        <span className="text-gray-600">{value || 'N/A'}</span>
      )
    },
    { key: 'routeName', header: 'Route' },
    { 
      key: 'annualFee', 
      header: 'Annual Fee',
      render: (value: number) => (
        <span className="font-semibold text-green-600">₹{value.toLocaleString()}</span>
      )
    },
    { 
      key: 'totalPaid', 
      header: 'Total Paid',
      render: (value: number) => (
        <span className="font-semibold text-blue-600">₹{value.toLocaleString()}</span>
      )
    },
    { 
      key: 'pendingBalance', 
      header: 'Pending Balance',
      render: (value: number) => (
        <span className={`font-semibold ${value > 0 ? 'text-red-600' : 'text-green-600'}`}>
          ₹{value.toLocaleString()}
        </span>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value: string) => (
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          value === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {value}
        </span>
      )
    },
  ];

  const paymentColumns = [
    { key: 'receiptNumber', header: 'Receipt Number' },
    { key: 'transactionId', header: 'Transaction ID' },
    { key: 'studentName', header: 'Student' },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value: number) => `₹${value}`
    },
    { key: 'paymentDate', header: 'Date' },
    { 
      key: 'paymentMethod', 
      header: 'Method',
      render: (value: string) => value.replace('_', ' ').toUpperCase()
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'completed' ? 'bg-success-100 text-success-800' :
          value === 'pending' ? 'bg-warning-100 text-warning-800' :
          'bg-danger-100 text-danger-800'
        }`}>
          {value}
        </span>
      )
    },
    { key: 'description', header: 'Description' },
  ];

  const monthlyPlansColumns = [
    { key: 'studentId', header: 'Student ID' },
    { key: 'studentName', header: 'Student Name' },
    { 
      key: 'month', 
      header: 'Month',
      render: (value: string) => {
        const [year, month] = value.split('-');
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${monthNames[parseInt(month) - 1]} ${year}`;
      }
    },
    { key: 'routeName', header: 'Route' },
    { 
      key: 'annualFee', 
      header: 'Annual Fee',
      render: (value: number) => `₹${value.toLocaleString()}`
    },
    { 
      key: 'status', 
      header: 'Plan Status',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'active' ? 'bg-success-100 text-success-800' :
          value === 'changed' ? 'bg-warning-100 text-warning-800' :
          'bg-claude-100 text-claude-600'
        }`}>
          {value}
        </span>
      )
    },
    { 
      key: 'studentStatus', 
      header: 'Student Status',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'active' ? 'bg-success-100 text-success-800' : 'bg-claude-100 text-claude-600'
        }`}>
          {value}
        </span>
      )
    },
  ];

  return (
    <div className="h-full flex flex-col space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-600 mt-1">Generate and download comprehensive reports</p>
        </div>
        <CustomButton onClick={downloadCurrentReport} className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700">
          <Download className="h-4 w-4 mr-2" />
          Download Report
        </CustomButton>
      </div>

      {/* Report Type Selector */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm flex-shrink-0">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex space-x-2">
            <CustomButton
              variant={reportType === 'students' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setReportType('students')}
              className={reportType === 'students' ? 'bg-gradient-to-r from-blue-600 to-purple-600' : ''}
            >
              <Users className="h-4 w-4 mr-2" />
              Students Report
            </CustomButton>
            <CustomButton
              variant={reportType === 'payments' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setReportType('payments')}
              className={reportType === 'payments' ? 'bg-gradient-to-r from-blue-600 to-purple-600' : ''}
            >
              <FileText className="h-4 w-4 mr-2" />
              Payments Report
            </CustomButton>
            <CustomButton
              variant={reportType === 'financial' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setReportType('financial')}
              className={reportType === 'financial' ? 'bg-gradient-to-r from-blue-600 to-purple-600' : ''}
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Financial Summary
            </CustomButton>
            <CustomButton
              variant={reportType === 'monthly-plans' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setReportType('monthly-plans')}
              className={reportType === 'monthly-plans' ? 'bg-gradient-to-r from-blue-600 to-purple-600' : ''}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Monthly Plans
            </CustomButton>
          </div>

          {reportType === 'payments' && (
            <div className="flex items-center space-x-2 border-l border-gray-200 pl-4">
              <Calendar className="h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
              />
              <span className="text-gray-500">to</span>
              <input
                type="date"
                value={dateRange.to}
                onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>
          )}
        </div>
      </div>

      {/* Financial Summary Cards */}
      {reportType === 'financial' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl border border-green-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center">
              <div className="p-3 bg-green-500 rounded-lg shadow-lg">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-green-700">Total Revenue</p>
                <p className="text-2xl font-semibold text-green-900">
                  ₹{financialSummary.totalRevenue.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl border border-yellow-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center">
              <div className="p-3 bg-yellow-500 rounded-lg shadow-lg">
                <span className="text-white font-semibold">!</span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-yellow-700">Pending Amount</p>
                <p className="text-2xl font-semibold text-yellow-900">
                  ₹{financialSummary.pendingAmount.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center">
              <div className="p-3 bg-blue-500 rounded-lg shadow-lg">
                <span className="text-white font-semibold">₹</span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-blue-700">Annual Expected</p>
                <p className="text-2xl font-semibold text-blue-900">
                  ₹{financialSummary.annualExpected.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl border border-purple-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center">
              <div className="p-3 bg-purple-500 rounded-lg shadow-lg">
                <span className="text-white font-semibold">%</span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-purple-700">Collection Rate</p>
                <p className="text-2xl font-semibold text-purple-900">
                  {financialSummary.collectionRate}%
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Data */}
      <div className="flex-1 min-h-0">
        {reportType === 'students' && (
          <div className="h-full flex flex-col">
            <div className="mb-4 flex-shrink-0">
              <h2 className="text-xl font-semibold text-gray-900">Students Report</h2>
              <p className="text-gray-600">Complete list of all students with their route assignments and payment status</p>
            </div>
            <div className="flex-1 min-h-0">
              <DataTable
                data={studentReport}
                columns={studentColumns}
                emptyMessage="No students found"
                pageSize={25}
              />
            </div>
          </div>
        )}

        {reportType === 'payments' && (
          <div className="h-full flex flex-col">
            <div className="mb-4 flex-shrink-0">
              <h2 className="text-xl font-semibold text-gray-900">Payments Report</h2>
              <p className="text-gray-600">
                Payment transactions from {new Date(dateRange.from).toLocaleDateString()} to {new Date(dateRange.to).toLocaleDateString()}
              </p>
            </div>
            <div className="flex-1 min-h-0">
              <DataTable
                data={paymentReport}
                columns={paymentColumns}
                emptyMessage="No payments found for the selected date range"
              />
            </div>
          </div>
        )}

        {reportType === 'monthly-plans' && (
          <div className="h-full flex flex-col">
            <div className="mb-4 flex-shrink-0">
              <h2 className="text-xl font-semibold text-gray-900">Monthly Plans Report</h2>
              <p className="text-gray-600">Detailed monthly plan breakdown for each student showing route changes and fees</p>
            </div>
            <div className="flex-1 min-h-0">
              <DataTable
                data={monthlyPlansReport}
                columns={monthlyPlansColumns}
                emptyMessage="No monthly plans found"
              />
            </div>
          </div>
        )}

        {reportType === 'financial' && (
          <div>
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Financial Summary</h2>
              <p className="text-gray-600">Overview of revenue, pending payments, and collection performance</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Students by Payment Status */}
              <div className="bg-white rounded-lg border border-claude-200 p-6">
                <h3 className="text-lg font-medium text-claude-900 mb-4">Students by Payment Status</h3>
                <div className="space-y-3">
                  {[
                    { 
                      label: 'Fully Paid', 
                      count: students.filter(s => {
                        let annualFee = s.annualFee;
                        if (s.distanceFromEndpoint && s.distanceFromEndpoint > 0) {
                          annualFee = calculateDistanceBasedFee(s.distanceFromEndpoint);
                        }
                        return s.totalPaid >= annualFee;
                      }).length, 
                      color: 'bg-success-500' 
                    },
                    { 
                      label: 'Partially Paid', 
                      count: students.filter(s => {
                        let annualFee = s.annualFee;
                        if (s.distanceFromEndpoint && s.distanceFromEndpoint > 0) {
                          annualFee = calculateDistanceBasedFee(s.distanceFromEndpoint);
                        }
                        return s.totalPaid > 0 && s.totalPaid < annualFee;
                      }).length, 
                      color: 'bg-warning-500' 
                    },
                    { label: 'No Payments', count: students.filter(s => s.totalPaid === 0).length, color: 'bg-danger-500' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className={`w-3 h-3 rounded-full ${item.color} mr-3`}></div>
                        <span className="text-claude-700">{item.label}</span>
                      </div>
                      <span className="font-medium text-claude-900">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment Methods Breakdown */}
              <div className="bg-white rounded-lg border border-claude-200 p-6">
                <h3 className="text-lg font-medium text-claude-900 mb-4">Payment Methods</h3>
                <div className="space-y-3">
                  {['online', 'cash', 'bank_transfer', 'check'].map((method) => {
                    const count = payments.filter(p => p.paymentMethod === method).length;
                    const amount = payments
                      .filter(p => p.paymentMethod === method)
                      .reduce((sum, p) => sum + p.amount, 0);
                    
                    return (
                      <div key={method} className="flex items-center justify-between">
                        <span className="text-claude-700 capitalize">
                          {method.replace('_', ' ')}
                        </span>
                        <div className="text-right">
                          <div className="font-medium text-claude-900">{count} transactions</div>
                          <div className="text-sm text-claude-600">₹{amount.toLocaleString()}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;
