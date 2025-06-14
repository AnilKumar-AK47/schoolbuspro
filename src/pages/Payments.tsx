import React, { useState, useMemo } from 'react';
import { Plus, Search, CreditCard, Calendar, FileText, DollarSign } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Payment } from '../types';
import Button from '../components/UI/Button';
import Modal from '../components/UI/Modal';
import { Table } from '../components/ui/table';
import PaymentForm from '../components/Forms/PaymentForm';

const Payments: React.FC = () => {
  const { state, getStudentPaymentHistory } = useApp();
  const { payments, students, routes, user } = state;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');

  const filteredPayments = useMemo(() => {
    let filtered = payments;

    // For non-admin users, only show their own payments
    if (user?.role !== 'admin' && user?.studentId) {
      filtered = payments.filter(payment => payment.studentId === user.studentId);
    }

    return filtered.filter(payment => {
      const matchesSearch = payment.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           payment.transactionId.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;
      const matchesMethod = methodFilter === 'all' || payment.paymentMethod === methodFilter;
      
      let matchesDate = true;
      if (dateFilter !== 'all') {
        const paymentDate = new Date(payment.paymentDate);
        const now = new Date();
        
        switch (dateFilter) {
          case 'today':
            matchesDate = paymentDate.toDateString() === now.toDateString();
            break;
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            matchesDate = paymentDate >= weekAgo;
            break;
          case 'month':
            matchesDate = paymentDate.getMonth() === now.getMonth() && 
                         paymentDate.getFullYear() === now.getFullYear();
            break;
        }
      }
      
      return matchesSearch && matchesStatus && matchesMethod && matchesDate;
    });
  }, [payments, searchTerm, statusFilter, methodFilter, dateFilter, user]);

  const handleAddPayment = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'online':
        return <CreditCard className="h-4 w-4 text-primary-500" />;
      case 'cash':
        return <DollarSign className="h-4 w-4 text-success-500" />;
      case 'bank_transfer':
        return <FileText className="h-4 w-4 text-purple-500" />;
      case 'check':
        return <FileText className="h-4 w-4 text-warning-500" />;
      default:
        return <CreditCard className="h-4 w-4 text-claude-500" />;
    }
  };

  const totalAmount = filteredPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const completedPayments = filteredPayments.filter(p => p.status === 'completed').length;

  const columns = [
    {
      key: 'transactionId',
      header: 'Transaction ID',
      render: (value: string) => (
        <span className="font-mono text-sm">{value}</span>
      )
    },
    {
      key: 'studentName',
      header: 'Student',
      render: (value: string) => (
        <span className="font-medium">{value}</span>
      )
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value: number) => (
        <span className="font-semibold text-success-600">${value}</span>
      )
    },
    {
      key: 'paymentDate',
      header: 'Date',
      render: (value: string) => (
        <div className="flex items-center">
          <Calendar className="h-4 w-4 text-claude-400 mr-2" />
          <span className="text-claude-600">
            {new Date(value).toLocaleDateString()}
          </span>
        </div>
      )
    },
    {
      key: 'paymentMethod',
      header: 'Method',
      render: (value: string) => (
        <div className="flex items-center">
          {getPaymentMethodIcon(value)}
          <span className="ml-2 text-sm capitalize">
            {value.replace('_', ' ')}
          </span>
        </div>
      )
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
    {
      key: 'description',
      header: 'Description',
      render: (value: string) => (
        <span className="text-claude-600 text-sm">{value || 'Payment'}</span>
      )
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-claude-900">Payments</h1>
          <p className="text-claude-600 mt-1">
            {user?.role === 'admin' 
              ? 'Track and manage all payment transactions' 
              : 'View your payment history and status'
            }
          </p>
        </div>
        {user?.role === 'admin' && (
          <Button onClick={handleAddPayment}>
            <Plus className="h-4 w-4 mr-2" />
            Record Payment
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-success-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-claude-600">Total Amount</p>
              <p className="text-xl font-semibold text-claude-900">
                ${totalAmount.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center">
            <CreditCard className="h-8 w-8 text-primary-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-claude-600">Total Transactions</p>
              <p className="text-xl font-semibold text-claude-900">
                {filteredPayments.length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-success-500 rounded-full flex items-center justify-center">
              <span className="text-white font-semibold text-sm">✓</span>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-claude-600">Completed</p>
              <p className="text-xl font-semibold text-claude-900">
                {completedPayments}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-warning-500 rounded-full flex items-center justify-center">
              <span className="text-white font-semibold text-sm">...</span>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-claude-600">Pending</p>
              <p className="text-xl font-semibold text-claude-900">
                {filteredPayments.filter(p => p.status === 'pending').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-claude-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-claude-400" />
            <input
              type="text"
              placeholder="Search payments..."
              className="pl-10 input-field"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <select
            className="input-field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
          
          <select
            className="input-field"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
          >
            <option value="all">All Methods</option>
            <option value="online">Online</option>
            <option value="cash">Cash</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="check">Check</option>
          </select>
          
          <select
            className="input-field"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>

          <div className="flex items-center text-sm text-claude-600">
            <span className="font-medium">
              {filteredPayments.length} transactions
            </span>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <Table
        data={filteredPayments}
        columns={columns}
        emptyMessage="No payments found"
      />

      {/* Add Payment Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title="Record New Payment"
        size="lg"
      >
        <PaymentForm onClose={handleCloseModal} />
      </Modal>
    </div>
  );
};

export default Payments;
