import React, { useState, useMemo } from 'react';
import { Download, FileText, Users, DollarSign, Calendar, Filter } from 'lucide-react';
import { useApp } from '../context/AppContext';
import CustomButton from '../components/UI/CustomButton';
import CustomTable from '../components/UI/CustomTable';

const Reports: React.FC = () => {
  const { state, getMonthlyPlansForStudent } = useApp();
  const { students, routes, payments } = state;
  
  const [reportType, setReportType] = useState<'students' | 'payments' | 'financial' | 'monthly-plans'>('students');
  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0]
  });

  const studentReport = useMemo(() => {
    return students.map(student => {
      const route = routes.find(r => r.id === student.assignedRouteId);
      return {
        studentId: student.studentId,
        fullName: student.fullName,
        email: student.email,
        routeName: route ? route.name : 'No Route',
        monthlyFee: student.routeFee,
        totalPaid: student.totalPaid,
        pendingBalance: student.pendingBalance,
        status: student.status,
      };
    });
  }, [students, routes]);

  const paymentReport = useMemo(() => {
    const filteredPayments = payments.filter(payment => {
      const paymentDate = new Date(payment.paymentDate);
      const fromDate = new Date(dateRange.from);
      const toDate = new Date(dateRange.to);
      return paymentDate >= fromDate && paymentDate <= toDate;
    });

    return filteredPayments.map(payment => ({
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
    
    const pendingAmount = students.reduce((sum, s) => sum + s.pendingBalance, 0);
    
    const monthlyExpected = students
      .filter(s => s.assignedRouteId)
      .reduce((sum, s) => sum + s.routeFee, 0);

    return {
      totalRevenue,
      pendingAmount,
      monthlyExpected,
      collectionRate: monthlyExpected > 0 ? ((totalRevenue / (monthlyExpected * 3)) * 100).toFixed(1) : '0',
    };
  }, [students, payments]);

  const monthlyPlansReport = useMemo(() => {
    const allPlans: any[] = [];
    
    students.forEach(student => {
      const plans = getMonthlyPlansForStudent(student.id);
      plans.forEach(plan => {
        allPlans.push({
          studentId: student.studentId,
          studentName: student.fullName,
          month: plan.month,
          routeName: plan.routeName,
          monthlyFee: plan.monthlyFee,
          status: plan.status,
          studentStatus: student.status,
        });
      });
    });

    return allPlans.sort((a, b) => a.studentName.localeCompare(b.studentName) || a.month.localeCompare(b.month));
  }, [students, getMonthlyPlansForStudent]);

  const downloadCSV = (data: any[], filename: string) => {
    if (data.length === 0) {
      alert('No data to export');
      return;
    }

    const headers = Object.keys(data[0]);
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
      case 'financial':
        const financialData = [
          { metric: 'Total Revenue', value: financialSummary.totalRevenue },
          { metric: 'Pending Amount', value: financialSummary.pendingAmount },
          { metric: 'Monthly Expected', value: financialSummary.monthlyExpected },
          { metric: 'Collection Rate (%)', value: financialSummary.collectionRate },
        ];
        downloadCSV(financialData, 'financial_summary');
        break;
      case 'monthly-plans':
        downloadCSV(monthlyPlansReport, 'monthly_plans_report');
        break;
    }
  };

  const studentColumns = [
    { key: 'studentId', header: 'Student ID' },
    { key: 'fullName', header: 'Full Name' },
    { key: 'email', header: 'Email' },
    { key: 'routeName', header: 'Route' },
    { 
      key: 'monthlyFee', 
      header: 'Monthly Fee',
      render: (value: number) => `$${value}`
    },
    { 
      key: 'totalPaid', 
      header: 'Total Paid',
      render: (value: number) => `$${value}`
    },
    { 
      key: 'pendingBalance', 
      header: 'Pending Balance',
      render: (value: number) => (
        <span className={value > 0 ? 'text-danger-600 font-medium' : 'text-success-600'}>
          ${value}
        </span>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'active' ? 'bg-success-100 text-success-800' : 'bg-claude-100 text-claude-600'
        }`}>
          {value}
        </span>
      )
    },
  ];

  const paymentColumns = [
    { key: 'transactionId', header: 'Transaction ID' },
    { key: 'studentName', header: 'Student' },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value: number) => `$${value}`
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
      key: 'monthlyFee', 
      header: 'Monthly Fee',
      render: (value: number) => `$${value}`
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-claude-900">Reports</h1>
          <p className="text-claude-600 mt-1">Generate and download comprehensive reports</p>
        </div>
        <CustomButton onClick={downloadCurrentReport}>
          <Download className="h-4 w-4 mr-2" />
          Download Report
        </CustomButton>
      </div>

      {/* Report Type Selector */}
      <div className="bg-white rounded-lg border border-claude-200 p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex space-x-2">
            <CustomButton
              variant={reportType === 'students' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setReportType('students')}
            >
              <Users className="h-4 w-4 mr-2" />
              Students Report
            </CustomButton>
            <CustomButton
              variant={reportType === 'payments' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setReportType('payments')}
            >
              <FileText className="h-4 w-4 mr-2" />
              Payments Report
            </CustomButton>
            <CustomButton
              variant={reportType === 'financial' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setReportType('financial')}
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Financial Summary
            </CustomButton>
            <CustomButton
              variant={reportType === 'monthly-plans' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setReportType('monthly-plans')}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Monthly Plans
            </CustomButton>
          </div>

          {reportType === 'payments' && (
            <div className="flex items-center space-x-2 border-l border-claude-200 pl-4">
              <Calendar className="h-4 w-4 text-claude-400" />
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                className="input-field text-sm py-1"
              />
              <span className="text-claude-500">to</span>
              <input
                type="date"
                value={dateRange.to}
                onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                className="input-field text-sm py-1"
              />
            </div>
          )}
        </div>
      </div>

      {/* Financial Summary Cards */}
      {reportType === 'financial' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-claude-200 p-6">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-success-500" />
              <div className="ml-3">
                <p className="text-sm font-medium text-claude-600">Total Revenue</p>
                <p className="text-2xl font-semibold text-claude-900">
                  ${financialSummary.totalRevenue.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg border border-claude-200 p-6">
            <div className="flex items-center">
              <div className="h-8 w-8 bg-warning-500 rounded-full flex items-center justify-center">
                <span className="text-white font-semibold text-sm">!</span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-claude-600">Pending Amount</p>
                <p className="text-2xl font-semibold text-claude-900">
                  ${financialSummary.pendingAmount.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg border border-claude-200 p-6">
            <div className="flex items-center">
              <div className="h-8 w-8 bg-primary-500 rounded-full flex items-center justify-center">
                <span className="text-white font-semibold text-sm">$</span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-claude-600">Monthly Expected</p>
                <p className="text-2xl font-semibold text-claude-900">
                  ${financialSummary.monthlyExpected.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg border border-claude-200 p-6">
            <div className="flex items-center">
              <div className="h-8 w-8 bg-purple-500 rounded-full flex items-center justify-center">
                <span className="text-white font-semibold text-sm">%</span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-claude-600">Collection Rate</p>
                <p className="text-2xl font-semibold text-claude-900">
                  {financialSummary.collectionRate}%
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Data */}
      <div>
        {reportType === 'students' && (
          <div>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-claude-900">Students Report</h2>
              <p className="text-claude-600">Complete list of all students with their route assignments and payment status</p>
            </div>
            <CustomTable
              data={studentReport}
              columns={studentColumns}
              emptyMessage="No students found"
            />
          </div>
        )}

        {reportType === 'payments' && (
          <div>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-claude-900">Payments Report</h2>
              <p className="text-claude-600">
                Payment transactions from {new Date(dateRange.from).toLocaleDateString()} to {new Date(dateRange.to).toLocaleDateString()}
              </p>
            </div>
            <CustomTable
              data={paymentReport}
              columns={paymentColumns}
              emptyMessage="No payments found for the selected date range"
            />
          </div>
        )}

        {reportType === 'monthly-plans' && (
          <div>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-claude-900">Monthly Plans Report</h2>
              <p className="text-claude-600">Detailed monthly plan breakdown for each student showing route changes and fees</p>
            </div>
            <CustomTable
              data={monthlyPlansReport}
              columns={monthlyPlansColumns}
              emptyMessage="No monthly plans found"
            />
          </div>
        )}

        {reportType === 'financial' && (
          <div>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-claude-900">Financial Summary</h2>
              <p className="text-claude-600">Overview of revenue, pending payments, and collection performance</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Students by Payment Status */}
              <div className="bg-white rounded-lg border border-claude-200 p-6">
                <h3 className="text-lg font-medium text-claude-900 mb-4">Students by Payment Status</h3>
                <div className="space-y-3">
                  {[
                    { label: 'Fully Paid', count: students.filter(s => s.pendingBalance === 0).length, color: 'bg-success-500' },
                    { label: 'Partially Paid', count: students.filter(s => s.pendingBalance > 0 && s.totalPaid > 0).length, color: 'bg-warning-500' },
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
                          <div className="text-sm text-claude-600">${amount.toLocaleString()}</div>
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
