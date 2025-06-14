
import React, { useState, useMemo } from 'react';
import { Plus, Search, Filter, Eye, CreditCard, Calendar, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Payment } from '../types';
import CustomButton from '../components/UI/CustomButton';
import { Button } from '../components/ui/button';
import Modal from '../components/UI/Modal';
import CustomTable from '../components/UI/CustomTable';
import PaymentForm from '../components/Forms/PaymentForm';

const Payments: React.FC = () => {
  const { state } = useApp();
  const { payments, students, routes } = state;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');

  const filteredPayments = useMemo(() => {
    let filtered = payments;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(payment =>
        payment.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.transactionId.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(payment => payment.status === statusFilter);
    }

    // Payment method filter
    if (paymentMethodFilter !== 'all') {
      filtered = filtered.filter(payment => payment.paymentMethod === paymentMethodFilter);
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      
      switch (dateFilter) {
        case 'today':
          filterDate.setHours(0, 0, 0, 0);
          filtered = filtered.filter(payment => new Date(payment.paymentDate) >= filterDate);
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          filtered = filtered.filter(payment => new Date(payment.paymentDate) >= filterDate);
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          filtered = filtered.filter(payment => new Date(payment.paymentDate) >= filterDate);
          break;
      }
    }

    return filtered.sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
  }, [payments, searchTerm, statusFilter, paymentMethodFilter, dateFilter]);

  const handleAddPayment = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const getTotalAmount = () => {
    return filteredPayments.reduce((sum, payment) => sum + payment.amount, 0);
  };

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
        <div className="flex items-center space-x-2">
          <User className="h-4 w-4 text-claude-400" />
          <span className="font-medium">{value}</span>
        </div>
      )
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value: number) => (
        <span className="font-medium text-success-600">${value.toFixed(2)}</span>
      )
    },
    {
      key: 'paymentDate',
      header: 'Date',
      render: (value: string) => (
        <div className="flex items-center space-x-2">
          <Calendar className="h-4 w-4 text-claude-400" />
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
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'online' ? 'bg-blue-100 text-blue-800' :
          value === 'cash' ? 'bg-green-100 text-green-800' :
          value === 'bank_transfer' ? 'bg-purple-100 text-purple-800' :
          'bg-orange-100 text-orange-800'
        }`}>
          {value.replace('_', ' ').toUpperCase()}
        </span>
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
          {value.toUpperCase()}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_: any, payment: Payment) => (
        <div className="flex space-x-2">
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => {/* View payment details */}}
            title="View Details"
          >
            <Eye className="h-4 w-4" />
          </CustomButton>
        </div>
      )
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-claude-900">Payments</h1>
          <p className="text-claude-600 mt-1">Track and manage student payments</p>
        </div>
        <CustomButton onClick={handleAddPayment}>
          <Plus className="h-4 w-4 mr-2" />
          Record Payment
        </CustomButton>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-success-100 rounded-lg">
              <CreditCard className="h-5 w-5 text-success-600" />
            </div>
            <div>
              <p className="text-sm text-claude-600">Total Payments</p>
              <p className="text-lg font-bold text-claude-900">{filteredPayments.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary-100 rounded-lg">
              <CreditCard className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-claude-600">Total Amount</p>
              <p className="text-lg font-bold text-claude-900">${getTotalAmount().toFixed(2)}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-warning-100 rounded-lg">
              <CreditCard className="h-5 w-5 text-warning-600" />
            </div>
            <div>
              <p className="text-sm text-claude-600">This Month</p>
              <p className="text-lg font-bold text-claude-900">
                {filteredPayments.filter(p => {
                  const paymentDate = new Date(p.paymentDate);
                  const now = new Date();
                  return paymentDate.getMonth() === now.getMonth() && paymentDate.getFullYear() === now.getFullYear();
                }).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-danger-100 rounded-lg">
              <CreditCard className="h-5 w-5 text-danger-600" />
            </div>
            <div>
              <p className="text-sm text-claude-600">Pending</p>
              <p className="text-lg font-bold text-claude-900">
                {payments.filter(p => p.status === 'pending').length}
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
            value={paymentMethodFilter}
            onChange={(e) => setPaymentMethodFilter(e.target.value)}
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
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
          </select>
          
          <Button variant="outline" className="flex items-center">
            <Filter className="h-4 w-4 mr-2" />
            Advanced Filters
          </Button>
        </div>
      </div>

      {/* Payments Table */}
      <CustomTable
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
