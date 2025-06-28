import React, { useState, useMemo } from 'react';
import { Plus, Search, Filter, Eye, CreditCard, Calendar, User, FileText } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { Payment } from '../types';
import CustomButton from '../components/UI/CustomButton';
import { Button } from '../components/ui/button';
import Modal from '../components/UI/Modal';
import DataTable from '../components/UI/DataTable';
import PaymentForm from '../components/Forms/PaymentForm';
import jsPDF from 'jspdf';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';

const Payments: React.FC = () => {
  const { payments, students, routes, paymentsLoading } = useDatabase();
  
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

  if (paymentsLoading) {
    return <div className="flex justify-center items-center h-64">Loading payments...</div>;
  }

  const handleAddPayment = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const getTotalAmount = () => {
    return filteredPayments.reduce((sum, payment) => sum + payment.amount, 0);
  };

  const handleDownloadPaymentReceipt = (payment: Payment) => {
    if (!payment || payment.status !== 'completed') return;
    
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    
    // Calculate dynamic content height
    let contentHeight = 20; // Base height for header
    const hasStudentId = payment.studentId && payment.studentId.trim() !== '';
    
    // Count non-empty fields to determine receipt height
    const fields = [
      { label: 'Student Name', value: payment.studentName },
      { label: 'Student ID', value: hasStudentId ? payment.studentId : '' },
      { label: 'Amount Paid', value: `₹${payment.amount.toLocaleString()}` },
      { label: 'Payment Method', value: payment.paymentMethod }
    ].filter(field => field.value && field.value.toString().trim() !== '');
    
    // Calculate receipt height based on content
    contentHeight += fields.length * 8 + 40; // Content + spacing
    
    let y = 15;
    const startX = 20;
    const pageWidth = 170; // A4 width minus margins
    
    // Draw border with dynamic height
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.5);
    doc.rect(15, 10, pageWidth, contentHeight);
    
    // Header section
    doc.setFillColor(34, 139, 34);
    doc.rect(15, 10, pageWidth, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('PAYMENT RECEIPT', 100, y + 8, { align: 'center' });
    doc.setTextColor(0, 0, 0);
    
    y += 25;
    
    // Receipt number and date
    const receiptNo = payment.transactionId;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Receipt No: ${receiptNo}`, startX, y);
    doc.text(`Date: ${new Date(payment.paymentDate).toLocaleDateString()}`, 150, y);
    
    y += 12;
    
    // Divider line
    doc.setLineWidth(0.3);
    doc.line(startX, y, startX + pageWidth - 10, y);
    
    y += 8;
    
    // Content section - only show non-empty fields
    doc.setFontSize(12);
    fields.forEach((field, index) => {
      if (field.value) {
        doc.setFont('helvetica', 'normal');
        doc.text(`${field.label}:`, startX, y);
        doc.setFont('helvetica', 'bold');
        
        // Special formatting for amount
        if (field.label === 'Amount Paid') {
          doc.setTextColor(34, 139, 34);
          doc.text(field.value.toString(), startX + 50, y);
          doc.setTextColor(0, 0, 0);
        } else {
          doc.text(field.value.toString(), startX + 50, y);
        }
        
        y += 8;
      }
    });
    
    // Add some spacing before footer
    y += 4;
    
    // Divider line
    doc.setLineWidth(0.3);
    doc.line(startX, y, startX + pageWidth - 10, y);
    
    y += 8;
    
    // Footer message
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text('Thank you for your payment!', startX, y);
    
    // Signature line (only if there's space)
    if (y + 15 < contentHeight + 10) {
      y += 10;
      doc.setTextColor(0, 0, 0);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.line(startX + 100, y, startX + 160, y);
      doc.text('Authorized Signature', startX + 130, y + 5, { align: 'center' });
    }
    
    // Save with more descriptive filename
    const studentName = payment.studentName.replace(/[^a-zA-Z0-9]/g, '_');
    const dateStr = new Date(payment.paymentDate).toISOString().split('T')[0];
    doc.save(`Payment_Receipt_${studentName}_${dateStr}_${payment.transactionId}.pdf`);
  };

  const columns = [
    {
      key: 'transactionId',
      header: 'Transaction ID',
      sortable: true,
      render: (value: string) => (
        <div className="flex items-center">
          <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
          <span className="font-mono text-sm text-gray-700 bg-gray-50 px-2 py-1 rounded-md">{value}</span>
        </div>
      )
    },
    {
      key: 'studentName',
      header: 'Student',
      sortable: true,
      render: (value: string) => (
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <User className="h-4 w-4 text-white" />
          </div>
          <div>
            <span className="font-medium text-gray-900">{value}</span>
          </div>
        </div>
      )
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      render: (value: number) => (
        <div className="flex items-center">
          <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full font-semibold text-sm">
            ₹{value.toFixed(2)}
          </div>
        </div>
      )
    },
    {
      key: 'paymentDate',
      header: 'Date',
      sortable: true,
      render: (value: string) => (
        <div className="flex items-center space-x-2">
          <Calendar className="h-4 w-4 text-gray-400" />
          <span className="text-gray-600 text-sm">
            {new Date(value).toLocaleDateString()}
          </span>
        </div>
      )
    },
    {
      key: 'paymentMethod',
      header: 'Method',
      render: (value: string) => {
        const methodStyles = {
          online: 'bg-blue-100 text-blue-800 border-blue-200',
          cash: 'bg-green-100 text-green-800 border-green-200',
          bank_transfer: 'bg-purple-100 text-purple-800 border-purple-200',
          check: 'bg-orange-100 text-orange-800 border-orange-200'
        };
        return (
          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${methodStyles[value as keyof typeof methodStyles] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
            {value.replace('_', ' ').toUpperCase()}
          </span>
        );
      }
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (value: string) => {
        const statusStyles = {
          completed: 'bg-green-100 text-green-800 border-green-200',
          pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
          failed: 'bg-red-100 text-red-800 border-red-200'
        };
        return (
          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusStyles[value as keyof typeof statusStyles] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
            {value.toUpperCase()}
          </span>
        );
      }
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_: unknown, payment: Payment) => (
        <div className="flex space-x-2">
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => {/* View payment details */}}
            className="hover:bg-blue-50 hover:text-blue-600"
            title="View Details"
          >
            <Eye className="h-4 w-4" />
          </CustomButton>
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleDownloadPaymentReceipt(payment)}
            className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
            title="Download Receipt"
            disabled={payment.status !== 'completed'}
          >
            <FileText className="h-4 w-4" />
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
          <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
          <p className="text-gray-600 mt-1">Track and manage student payments</p>
        </div>
        <CustomButton onClick={handleAddPayment} className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
          <Plus className="h-4 w-4 mr-2" />
          Record Payment
        </CustomButton>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl border border-green-200 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-green-500 rounded-lg shadow-lg">
              <CreditCard className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-green-700 font-medium">Total Payments</p>
              <p className="text-2xl font-bold text-green-900">{filteredPayments.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-blue-500 rounded-lg shadow-lg">
              <CreditCard className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-blue-700 font-medium">Total Amount</p>
              <p className="text-2xl font-bold text-blue-900">₹{getTotalAmount().toFixed(2)}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl border border-yellow-200 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-yellow-500 rounded-lg shadow-lg">
              <Calendar className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-yellow-700 font-medium">This Month</p>
              <p className="text-2xl font-bold text-yellow-900">
                {filteredPayments.filter(p => {
                  const paymentDate = new Date(p.paymentDate);
                  const now = new Date();
                  return paymentDate.getMonth() === now.getMonth() && paymentDate.getFullYear() === now.getFullYear();
                }).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl border border-red-200 p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-red-500 rounded-lg shadow-lg">
              <CreditCard className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-red-700 font-medium">Pending</p>
              <p className="text-2xl font-bold text-red-900">
                {payments.filter(p => p.status === 'pending').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search payments..."
              className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <RadixSelect.Root
            value={statusFilter}
            onValueChange={value => setStatusFilter(value)}
          >
            <RadixSelect.Trigger
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all flex items-center justify-between"
              aria-label="Status Filter"
            >
              <RadixSelect.Value placeholder="All Status" />
              <RadixSelect.Icon>
                <ChevronDownIcon />
              </RadixSelect.Icon>
            </RadixSelect.Trigger>
            <RadixSelect.Portal>
              <RadixSelect.Content
                className="z-50 bg-white rounded shadow-lg max-h-56 overflow-y-auto"
                position="popper"
                style={{ width: 'var(--radix-select-trigger-width)' }}
              >
                <RadixSelect.Viewport>
                  <RadixSelect.Item
                    value="all"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>All Status</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="completed"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Completed</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="pending"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Pending</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="failed"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Failed</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>
          
          <RadixSelect.Root
            value={paymentMethodFilter}
            onValueChange={value => setPaymentMethodFilter(value)}
          >
            <RadixSelect.Trigger
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all flex items-center justify-between"
              aria-label="Payment Method Filter"
            >
              <RadixSelect.Value placeholder="All Methods" />
              <RadixSelect.Icon>
                <ChevronDownIcon />
              </RadixSelect.Icon>
            </RadixSelect.Trigger>
            <RadixSelect.Portal>
              <RadixSelect.Content
                className="z-50 bg-white rounded shadow-lg max-h-56 overflow-y-auto"
                position="popper"
                style={{ width: 'var(--radix-select-trigger-width)' }}
              >
                <RadixSelect.Viewport>
                  <RadixSelect.Item
                    value="all"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>All Methods</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="online"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Online</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="cash"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Cash</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="bank_transfer"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Bank Transfer</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="check"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Check</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>
          
          <RadixSelect.Root
            value={dateFilter}
            onValueChange={value => setDateFilter(value)}
          >
            <RadixSelect.Trigger
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all flex items-center justify-between"
              aria-label="Date Filter"
            >
              <RadixSelect.Value placeholder="All Time" />
              <RadixSelect.Icon>
                <ChevronDownIcon />
              </RadixSelect.Icon>
            </RadixSelect.Trigger>
            <RadixSelect.Portal>
              <RadixSelect.Content
                className="z-50 bg-white rounded shadow-lg max-h-56 overflow-y-auto"
                position="popper"
                style={{ width: 'var(--radix-select-trigger-width)' }}
              >
                <RadixSelect.Viewport>
                  <RadixSelect.Item
                    value="all"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>All Time</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="today"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Today</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="week"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Last 7 Days</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="month"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Last 30 Days</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>
          
          <Button variant="outline" className="flex items-center border-gray-300 hover:border-blue-500 hover:text-blue-600 transition-all">
            <Filter className="h-4 w-4 mr-2" />
            Advanced Filters
          </Button>
        </div>
      </div>

      {/* Payments Table */}
      <DataTable
        data={filteredPayments}
        columns={columns}
        emptyMessage="No payments found"
        pageSize={25}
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
