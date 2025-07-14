import React, { useState, useMemo } from 'react';
import { Plus, Search, Filter, Eye, CreditCard, Calendar, User, FileText, Receipt } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { Payment, Student } from '../types';
import { useApp } from '../context/AppContext';

import PaymentForm from '../components/Forms/PaymentForm';
import jsPDF from 'jspdf';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';
import { calculateDistanceBasedFee } from '../lib/utils';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import CustomButton from '@/components/ui/CustomButton';
import DataTable from '@/components/ui/DataTable';
import Modal from '@/components/ui/Modal';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

const Payments: React.FC = () => {
  const { payments, students, routes, branches, buses, paymentsLoading, searchPaymentsByReceipt } = useDatabase();
  const { toast } = useToast();
  const { user } = useApp().state;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [receiptSearchTerm, setReceiptSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [isSearchingReceipt, setIsSearchingReceipt] = useState(false);
  const [searchedPayments, setSearchedPayments] = useState<Payment[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const filteredPayments = useMemo(() => {
    let filtered = payments;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(payment =>
        payment.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.transactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase())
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

    // Custom date filter
    if (selectedDate) {
      const selectedDateStart = new Date(selectedDate);
      selectedDateStart.setHours(0, 0, 0, 0);
      const selectedDateEnd = new Date(selectedDate);
      selectedDateEnd.setHours(23, 59, 59, 999);
      
      filtered = filtered.filter(payment => {
        const paymentDate = new Date(payment.paymentDate);
        return paymentDate >= selectedDateStart && paymentDate <= selectedDateEnd;
      });
    }

    return filtered.sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
  }, [payments, searchTerm, statusFilter, paymentMethodFilter, dateFilter, selectedDate]);

  // Use searched payments if we're searching by receipt, otherwise use filtered payments
  const displayPayments = isSearchingReceipt ? searchedPayments : filteredPayments;

  const handleReceiptSearch = async () => {
    if (!receiptSearchTerm.trim()) {
      setSearchedPayments([]);
      setIsSearchingReceipt(false);
      return;
    }

    setIsSearchingReceipt(true);
    try {
      const results = await searchPaymentsByReceipt(receiptSearchTerm);
      setSearchedPayments(results);
    } catch (error) {
      console.error('Error searching by receipt:', error);
      setSearchedPayments([]);
    }
  };

  const handleClearReceiptSearch = () => {
    setReceiptSearchTerm('');
    setSearchedPayments([]);
    setIsSearchingReceipt(false);
  };

  const handleClearDateFilter = () => {
    setSelectedDate(null);
    setShowDatePicker(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleReceiptSearch();
    }
  };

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
    return displayPayments.reduce((sum, payment) => sum + payment.amount, 0);
  };

  const handleDownloadPaymentReceipt = (payment: Payment) => {
    if (!payment || payment.status !== 'completed') return;
    
    try {
      // Get student information
      const student = students.find(s => s.id === payment.studentId);
      if (!student) {
        console.error('Student not found for payment:', payment);
        return;
      }

      // Helper function to convert number to words
      const numberToWords = (num: number): string => {
        const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
        const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
        const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        
        if (num === 0) return 'Zero';
        
        const convertHundreds = (n: number): string => {
          let str = '';
          if (n > 99) {
            str += ones[Math.floor(n / 100)] + ' Hundred ';
            n %= 100;
          }
          if (n > 19) {
            str += tens[Math.floor(n / 10)] + ' ';
            n %= 10;
          } else if (n > 9) {
            return str + teens[n - 10];
          }
          return str + ones[n];
        };
        
        if (num < 1000) return convertHundreds(num).trim();
        if (num < 100000) {
          const thousands = Math.floor(num / 1000);
          const remainder = num % 1000;
          return convertHundreds(thousands).trim() + ' Thousand' + (remainder > 0 ? ' ' + convertHundreds(remainder).trim() : '');
        }
        if (num < 10000000) {
          const lakhs = Math.floor(num / 100000);
          const remainder = num % 100000;
          return convertHundreds(lakhs).trim() + ' Lakh' + (remainder > 0 ? ' ' + numberToWords(remainder) : '');
        }
        return num.toString();
      };

      // Get branch info
      let branchId: string | undefined;
      type StudentWithBranch = Student & { branchId?: string; branch_id?: string };
      const studentWithBranch = student as StudentWithBranch;
      
      if (studentWithBranch.branchId) {
        branchId = studentWithBranch.branchId;
      } else if (studentWithBranch.branch_id) {
        branchId = studentWithBranch.branch_id;
      }
      
      const branch = branchId ? branches?.find(b => b.id === branchId) : undefined;
      const branchName = branch ? branch.name : '';
      
      // Calculate fees
      const annualFee = student.distanceFromEndpoint && student.distanceFromEndpoint > 0
        ? calculateDistanceBasedFee(student.distanceFromEndpoint)
        : student.annualFee;
      const amountPaid = payment.amount;
      // Calculate total paid by summing all completed payments for this student
      const totalPaid = payments
        .filter(p => p.studentId === student.id && p.status === 'completed')
        .reduce((sum, p) => sum + p.amount, 0);
      const pendingAmount = Math.max(annualFee - totalPaid, 0);
      const amountInWords = numberToWords(Math.floor(amountPaid)) + ' Rupees Only';
      
      // Get route and bus info
      const route = student.assignedRouteId ? routes?.find(r => r.id === student.assignedRouteId) : null;
      const bus = student.assignedBusId ? buses?.find(b => b.id === student.assignedBusId) : null;
      
      // Prepare student details rows
      const studentDetailsRows: Array<{left: string, leftValue: string, right: string, rightValue: string}> = [];
      
      // Always include basic info
      studentDetailsRows.push({
        left: 'Student ID:', leftValue: student.studentId,
        right: 'Class:', rightValue:
          student.class === 'junior inter'
            ? 'Jr. Inter'
            : student.class === 'senior inter'
            ? 'Sr. Inter'
            : student.class || ''
      });
      
      studentDetailsRows.push({
        left: 'Name:', leftValue: student.fullName,
        right: 'Phone:', rightValue: student.phone
      });
      
      // Only add route/bus row if at least one has value
      if (route || bus) {
        studentDetailsRows.push({
          left: 'Route:', leftValue: route ? route.name : '',
          right: 'Bus No:', rightValue: bus ? bus.busId : ''
        });
      }
      
      // Only add pickup location row if it has value
      if (student.pickupLocation && student.pickupLocation.trim() !== '') {
        studentDetailsRows.push({
          left: 'Pickup Location:', leftValue: student.pickupLocation,
          right: 'Branch:', rightValue: branchName || ''
        });
      } else if (branchName) {
        // If no pickup location but branch exists, show branch on its own row
        studentDetailsRows.push({
          left: 'Branch:', leftValue: branchName,
          right: '',
          rightValue: ''
        });
      }
      
      let y = 10;
      const startX = 15;
      const colWidth = 90;
      const rowHeight = 8;
      
      // Calculate dynamic table height based on number of rows
      const tableHeight = studentDetailsRows.length * rowHeight;
      
      // Calculate total receipt height dynamically
      const baseHeight = 60; // Header + receipt details + fee section + footer
      const totalReceiptHeight = baseHeight + tableHeight + 80; // Add some buffer
      
      // Create PDF
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      
      // Header with dynamic border
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.5);
      doc.rect(10, 10, 190, totalReceiptHeight);
      
      // Receipt title as main header
      doc.setFillColor(50, 50, 50);
      doc.rect(10, y, 190, 12, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('TRANSPORT FEE RECEIPT', 105, y + 8, { align: 'center' });
      doc.setTextColor(0, 0, 0);
      
      y += 17;
      
      // Receipt details
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Receipt No: ${payment.receiptNumber}`, 15, y);
      doc.text(`Date: ${new Date(payment.paymentDate).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`, 150, y);
      
      y += 10;
      
      // Student details table
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('STUDENT DETAILS', 15, y);
      y += 5;
      
      // Draw dynamic table for student details
      doc.setLineWidth(0.2);
      doc.rect(startX, y, colWidth * 2, tableHeight);
      
      // Vertical line in middle
      doc.line(startX + colWidth, y, startX + colWidth, y + tableHeight);
      
      // Horizontal lines for rows
      for (let i = 1; i <= studentDetailsRows.length; i++) {
        doc.line(startX, y + (i * rowHeight), startX + (colWidth * 2), y + (i * rowHeight));
      }
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      
      // Render dynamic rows
      studentDetailsRows.forEach((row, index) => {
        const rowY = y + ((index + 1) * rowHeight) - 2;
        
        // Left column
        if (row.left && row.leftValue) {
          doc.text(row.left, startX + 2, rowY);
          doc.setFont('helvetica', 'bold');
          doc.text(row.leftValue, startX + 30, rowY);
          doc.setFont('helvetica', 'normal');
        }
        
        // Right column
        if (row.right && row.rightValue) {
          doc.text(row.right, startX + colWidth + 2, rowY);
          doc.setFont('helvetica', 'bold');
          doc.text(row.rightValue, startX + colWidth + 20, rowY);
          doc.setFont('helvetica', 'normal');
        }
      });
      
      y += tableHeight + 10;
      
      // Fee details table
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('FEE DETAILS', 15, y);
      y += 5;
      // Fee table
      const feeTableCols = ['Description', 'Amount (Rs)'];
      const feeTableRows = [
        ['Current Payment Amount', amountPaid.toLocaleString('en-IN')],
        ['Total Paid', totalPaid.toLocaleString('en-IN')],
        ['Pending Fee', pendingAmount.toLocaleString('en-IN')],
        ['Annual Fee', annualFee.toLocaleString('en-IN')],
      ];
      // Draw fee table header
      doc.setFillColor(240, 240, 240);
      doc.rect(startX, y, 180, 8, 'F');
      doc.rect(startX, y, 180, 8);
      doc.line(startX + 120, y, startX + 120, y + 8);
      doc.setFont('helvetica', 'bold');
      doc.text(feeTableCols[0], startX + 40, y + 6);
      doc.text(feeTableCols[1], startX + 140, y + 6, { align: 'center' });
      y += 8;
      // Draw fee table rows
      doc.setFont('helvetica', 'normal');
      feeTableRows.forEach((row, index) => {
        doc.rect(startX, y, 180, 8);
        doc.line(startX + 120, y, startX + 120, y + 8);
        doc.text(row[0], startX + 2, y + 6);
        doc.setFont('helvetica', 'bold');
        doc.text(row[1], startX + 178, y + 6, { align: 'right' });
        doc.setFont('helvetica', 'normal');
        // Highlight current payment row
        if (index === 0) {
          doc.setFillColor(220, 255, 220);
          doc.rect(startX, y, 180, 8, 'F');
          doc.rect(startX, y, 180, 8);
          doc.line(startX + 120, y, startX + 120, y + 8);
          doc.text(row[0], startX + 2, y + 6);
          doc.setFont('helvetica', 'bold');
          doc.text(row[1], startX + 178, y + 6, { align: 'right' });
          doc.setFont('helvetica', 'normal');
        }
        y += 8;
      });
      
      y += 8;
      
      // Amount in words (only if significant amount)
      if (amountPaid > 0) {
        doc.setFont('helvetica', 'bold');
        doc.text('Amount in words:', startX, y);
        doc.setFont('helvetica', 'italic');
        doc.text(amountInWords, startX + 35, y);
        y += 8;
      }
      
      // Payment details
      doc.setFont('helvetica', 'normal');
      doc.text(`Payment Mode: ${payment.paymentMethod.replace('_', ' ').toUpperCase()}`, startX, y);
      doc.text(`Transaction Date: ${new Date(payment.paymentDate).toLocaleDateString('en-IN')}`, startX + 100, y);
      
      y += 15;
      
      // Signature section
      doc.line(25, y, 85, y);
      doc.line(125, y, 185, y);
      doc.text('Received By', 55, y + 5, { align: 'center' });
      doc.text('Authorized Signatory', 155, y + 5, { align: 'center' });
      
      // Footer
      y += 12;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.text('This is a computer generated receipt', 105, y, { align: 'center' });
      
      // Save the PDF
      const studentName = payment.studentName.replace(/[^a-zA-Z0-9]/g, '_');
      const dateStr = new Date(payment.paymentDate).toISOString().split('T')[0];
      doc.save(`Transport_Receipt_${studentName}_${dateStr}_${payment.receiptNumber}.pdf`);
      
      toast({
        title: "Success",
        description: `Receipt generated successfully! Receipt number: ${payment.receiptNumber}`,
      });
    } catch (error) {
      console.error('Error generating payment receipt:', error);
      toast({
        title: "Error",
        description: "Failed to generate receipt",
        variant: "destructive",
      });
    }
  };

  const columns = [
    {
      key: 'receiptNumber',
      header: 'Receipt Number',
      sortable: true,
      render: (value: string) => (
        <div className="flex items-center">
          <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
          <span className="font-mono text-sm text-gray-700 bg-green-50 px-2 py-1 rounded-md">{value}</span>
        </div>
      )
    },
    {
      key: 'transactionId',
      header: 'Transaction ID',
      sortable: true,
      render: (value: string) => (
        <div className="flex items-center">
          <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
          <span className="font-mono text-sm text-gray-700 bg-blue-50 px-2 py-1 rounded-md">{value}</span>
        </div>
      )
    },
    {
      key: 'studentName',
      header: 'Student',
      sortable: true,
      render: (value: string) => (
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center ">
            <User className="h-4 w-4 text-white" />
          </div>
          <div>
            <span className="font-medium text-gray-900 whitespace-nowrap">{value}</span>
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
      className: 'w-[200px]',
      render: (value: string) => {
        const methodStyles = {
          online: 'bg-blue-100 text-blue-800 border-blue-200',
          cash: 'bg-green-100 text-green-800 border-green-200',
          bank_transfer: 'bg-purple-100 text-purple-800 border-purple-200',
          check: 'bg-orange-100 text-orange-800 border-orange-200'
        };
        return (
          <span className={`px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${methodStyles[value as keyof typeof methodStyles] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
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
          {/* <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => {}}
            className="hover:bg-blue-50 hover:text-blue-600"
            title="View Details"
          >
            <Eye className="h-4 w-4" />
          </CustomButton> */}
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
        {user?.role !== 'admin' && (
          <CustomButton onClick={handleAddPayment} className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
            <Plus className="h-4 w-4 mr-2" />
            Record Payment
          </CustomButton>
        )}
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
              <p className="text-2xl font-bold text-green-900">{displayPayments.length}</p>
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
                {displayPayments.filter(p => {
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

      {/* Receipt Search */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-200 p-6 shadow-sm">
        <div className="flex items-center space-x-3 mb-4">
          <Receipt className="h-6 w-6 text-indigo-600" />
          <h3 className="text-lg font-semibold text-indigo-900">Search by Receipt Number</h3>
        </div>
        <div className="mb-3 p-3 bg-indigo-100 rounded-lg">
          <p className="text-sm text-indigo-800">
            <strong>How to search:</strong> Enter the receipt number in the format <code className="bg-white px-1 rounded">REC/2025/STUDENT_ID/410810</code> or just part of it. 
            You can search by year, student ID, or the full receipt number. This search shows receipts from actual payment transactions.
          </p>
        </div>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-indigo-400" />
            <input
              type="text"
              placeholder="Enter receipt number (e.g., REC/2025/STUDENT_ID/410810)"
              className="pl-10 w-full px-4 py-2 border border-indigo-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all bg-white"
              value={receiptSearchTerm}
              onChange={(e) => setReceiptSearchTerm(e.target.value)}
              onKeyPress={handleKeyPress}
            />
          </div>
          <div className="flex space-x-2">
            <CustomButton
              onClick={handleReceiptSearch}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2"
              disabled={!receiptSearchTerm.trim()}
            >
              <Search className="h-4 w-4 mr-2" />
              Search Receipt
            </CustomButton>
            {isSearchingReceipt && (
              <CustomButton
                onClick={handleClearReceiptSearch}
                variant="outline"
                className="border-indigo-300 text-indigo-600 hover:bg-indigo-50"
              >
                Clear
              </CustomButton>
            )}
          </div>
        </div>
        {isSearchingReceipt && (
          <div className="mt-3 text-sm text-indigo-700">
            {searchedPayments.length > 0 ? (
              <span>Found {searchedPayments.length} payment(s) for receipt number "{receiptSearchTerm}"</span>
            ) : (
              <span>No payments found for receipt number "{receiptSearchTerm}"</span>
            )}
          </div>
        )}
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
          
          <div className="relative">
            <div className="flex items-center">
              <button
                className="px-4 py-2 border border-gray-300 rounded-lg hover:border-blue-500 hover:text-blue-600 transition-all flex items-center"
                title="Pick a date to filter payments"
                onClick={() => setShowDatePicker(v => !v)}
                type="button"
              >
                <Calendar className="h-4 w-4 mr-2" />
                {selectedDate ? selectedDate.toLocaleDateString() : 'Pick Date'}
              </button>
              {selectedDate && (
                <button
                  className="ml-2 p-1 text-gray-400 hover:text-red-500 transition-colors"
                  title="Clear date filter"
                  onClick={handleClearDateFilter}
                  type="button"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
            {showDatePicker && (
              <div className="absolute right-0 top-full mt-1 z-50 bg-white rounded shadow-lg p-1 w-[200px]">
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                  <DatePicker
                    value={selectedDate || new Date()}
                    onChange={date => {
                      setSelectedDate(date);
                      setShowDatePicker(false);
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
                    sx={{ fontSize: 12, minWidth: 180, height: '30px' }}
                  />
                </LocalizationProvider>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <DataTable
        data={displayPayments}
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
