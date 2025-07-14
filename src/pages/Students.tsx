import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Search, Upload, CreditCard, Receipt, Calendar, Archive, FileText } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { Student } from '../types';
import CustomButton from '../components/ui/CustomButton';
import Modal from '../components/ui/Modal';
import DataTable from '../components/ui/DataTable';
import StudentForm from '../components/Forms/StudentForm';
import PaymentForm from '../components/Forms/PaymentForm';
import InstallmentPaymentForm from '../components/Forms/InstallmentPaymentForm';
import StudentTransactions from '../components/StudentTransactions';
import CSVUpload from '../components/Forms/CSVUpload';
import { useToast } from '../hooks/use-toast';
import { calculateDistanceBasedFee } from '../lib/utils';
import jsPDF from 'jspdf';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';
import { studentsService } from '../services/database';
import { useApp } from '../context/AppContext';

const Students: React.FC = () => {
  const { students, routes, buses, branches, deleteStudent, updateStudent, studentsLoading, createPayment, payments } = useDatabase();
  const { toast } = useToast();
  const { feeSlabs } = useDatabase(); // Add this
  const { state } = useApp();
  const { user } = state;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isInstallmentModalOpen, setIsInstallmentModalOpen] = useState(false);
  const [isTransactionsModalOpen, setIsTransactionsModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [selectedStudentForPayment, setSelectedStudentForPayment] = useState<Student | null>(null);
  const [selectedStudentForInstallment, setSelectedStudentForInstallment] = useState<Student | null>(null);
  const [selectedStudentForTransactions, setSelectedStudentForTransactions] = useState<Student | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [routeFilter, setRouteFilter] = useState<string>('all');
  const [busFilter, setBusFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');

  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const matchesSearch = student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           student.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           student.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || student.status === statusFilter;
      
      const matchesRoute = routeFilter === 'all' || 
                          (routeFilter === 'unassigned' && !student.assignedRouteId) ||
                          student.assignedRouteId === routeFilter;

      const matchesBus = busFilter === 'all' || 
                        (busFilter === 'unassigned' && !student.assignedBusId) ||
                        student.assignedBusId === busFilter;
      
      const matchesBranch = branchFilter === 'all' || 
                           (branchFilter === 'unassigned' && !student.branchId) ||
                           student.branchId === branchFilter;
      
      const matchesPendingBalance = statusFilter !== 'pending_payment' || 
                                   (student.pendingBalance > 0);
      
      return matchesSearch && matchesStatus && matchesRoute && matchesBus && matchesBranch && matchesPendingBalance;
    });
  }, [students, searchTerm, statusFilter, routeFilter, busFilter, branchFilter]);

  const handleAddStudent = () => {
    setEditingStudent(null);
    setIsModalOpen(true);
  };

  const handleEditStudent = (student: Student) => {
    setEditingStudent(student);
    setIsModalOpen(true);
  };

  const handleRecordPayment = (student: Student) => {
    setSelectedStudentForPayment(student);
    setIsPaymentModalOpen(true);
  };

  const handleInstallmentPayment = (student: Student) => {
    setSelectedStudentForInstallment(student);
    setIsInstallmentModalOpen(true);
  };

  const handleViewTransactions = (student: Student) => {
    setSelectedStudentForTransactions(student);
    setIsTransactionsModalOpen(true);
  };
 // Helper function to get fee slab distance range
 const getFeeSlabRange = (feeSlabId: string | null | undefined) => {
  if (!feeSlabId) return 'Not specified';
  const feeSlab = feeSlabs.find(fs => fs.id === feeSlabId);
  if (!feeSlab) return 'Unknown range';
  return `${feeSlab.minDistance}-${feeSlab.maxDistance} km`;
};

// Helper function to get annual fee from fee slab
const getAnnualFeeFromFeeSlab = (student: Student) => {
  if (student.feeSlabId) {
    const feeSlab = feeSlabs.find(fs => fs.id === student.feeSlabId);
    if (feeSlab) {
      return feeSlab.annualFee;
    }
  }
  
  // Fallback to distance-based calculation if no fee slab
  if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
    return calculateDistanceBasedFee(student.distanceFromEndpoint);
  }
  
  return student.annualFee;
};

  const handleDeleteStudent = async (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    const studentName = student?.fullName || 'this student';
    
    const action = window.confirm(
      `Are you sure you want to delete "${studentName}"?\n\n` +
      `⚠️ Warning: This will permanently remove the student record.\n` +
      `If the student has payment history, deletion will be blocked.\n\n` +
      `Consider using "Archive" (mark as inactive) instead if you want to keep records.`
    );
    
    if (action) {
      try {
        await deleteStudent(studentId);
        toast({
          title: "Success",
          description: `Student "${studentName}" deleted successfully`,
        });
      } catch (error) {
        
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        
        // Check if it's a payment-related error and offer archive option
        if (errorMessage.includes('payment record')) {
          const archiveAction = window.confirm(
            `Cannot delete "${studentName}" due to payment history.\n\n` +
            `Would you like to archive this student instead?\n` +
            `(This will mark them as inactive while preserving all records)`
          );
          
          if (archiveAction) {
            handleArchiveStudent(studentId);
            return;
          }
        }
        
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      }
    }
  };

  const handleArchiveStudent = async (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;
    
    try {
      await updateStudent({
        id: studentId,
        data: { status: 'inactive' }
      });
      
      toast({
        title: "Success",
        description: `Student "${student.fullName}" archived successfully`,
      });
    } catch (error) {
      // console.error('Error archiving student:', error);
      toast({
        title: "Error",
        description: "Failed to archive student",
        variant: "destructive",
      });
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingStudent(null);
  };

  const handleClosePaymentModal = () => {
    setIsPaymentModalOpen(false);
    setSelectedStudentForPayment(null);
  };

  const handleCloseInstallmentModal = () => {
    setIsInstallmentModalOpen(false);
    setSelectedStudentForInstallment(null);
  };

  const handleCloseTransactionsModal = () => {
    setIsTransactionsModalOpen(false);
    setSelectedStudentForTransactions(null);
  };

  const handleBulkUpload = async (csvData: unknown[]) => {
    try {
          // console.log('Bulk upload data:', csvData);
      
      // Process each student from CSV
      for (const row of csvData) {
        const studentData = row as Record<string, unknown>;
        
        // Map CSV data to student object
        const student: Omit<Student, 'id' | 'createdAt' | 'updatedAt'> = {
          fullName: studentData.fullName as string,
          studentId: studentData.studentId as string,
          class: studentData.class as Student['class'],
          academicYear: studentData.academicYear as string,
          email: studentData.email as string,
          phone: studentData.phone as string,
          address: studentData.address as string,
          pickupLocation: studentData.pickupLocation as string,
          distanceFromEndpoint: parseFloat(studentData.distanceFromEndpoint as string) || 0,
          emergencyContact: {
            name: studentData.emergencyContactName as string,
            phone: studentData.emergencyContactPhone as string,
            relationship: studentData.emergencyContactRelationship as string,
          },
          assignedRouteId: studentData.assignedRouteId as string || null,
          assignedBusId: studentData.assignedBusId as string || null,
          branchId: studentData.branchId as string || null,
          feeSlabId: studentData.feeSlabId as string || null,
          status: (studentData.status as 'active' | 'inactive') || 'active',
          annualFee: parseFloat(studentData.annualFee as string) || 0,
          totalPaid: 0,
          pendingBalance: 0,
          routeChangeHistory: []
        };

        // Create student in database
        await studentsService.create(student);
      }

      toast({
        title: "Success",
        description: `Successfully uploaded ${csvData.length} students`,
      });
    } catch (error) {
      // console.error('Error processing bulk upload:', error);  
      toast({
        title: "Error",
        description: "Failed to upload students. Please check the CSV format and try again.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const getRouteName = (routeId: string | null) => {
    if (!routeId) return 'Not Assigned';
    const route = routes.find(r => r.id === routeId);
    return route ? route.name : 'Unknown Route';
  };

  const getBusInfo = (busId: string | null) => {
    if (!busId) return 'Not Assigned';
    const bus = buses.find(b => b.id === busId);
    return bus ? `${bus.busId} - ${bus.driverName}` : 'Unknown Bus';
  };

  const csvTemplateHeaders = [
    'fullName',
    'studentId',
    'class',
    'academicYear',
    'email',
    'phone',
    'address',
    'pickupLocation',
    'emergencyContactName',
    'emergencyContactPhone',
    'emergencyContactRelationship',
    'assignedRouteId',
    'assignedBusId',
    'branchId',
    'feeSlabId',
    'annualFee',
    'status'
  ];

  const handleDownloadReceipt = async (student: Student) => {
    // console.log('handleDownloadReceipt called with student:', student);   
    if (!student || student.totalPaid <= 0) {
      // console.log('Student has no payments, returning early');
      return;
    }
    
    try {
      // console.log('Starting receipt generation...');
      
      // Get existing payment records for this student
      const studentPayments = payments.filter(p => p.studentId === student.id);
      
      // Use the most recent payment's receipt number, or generate a new one if no payments exist
      let receiptNo: string;
      if (studentPayments.length > 0) {
        // Use the most recent payment's receipt number
        const mostRecentPayment = studentPayments.sort((a, b) => 
          new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime()
        )[0];
        receiptNo = mostRecentPayment.receiptNumber;
        // console.log('Using existing receipt number:', receiptNo);
      } else {
        // This shouldn't happen since we check totalPaid > 0, but just in case
        const today = new Date();
        receiptNo = `REC/${today.getFullYear()}/${student.studentId}/${Date.now().toString().slice(-6)}`;
        // console.log('Generated new receipt number:', receiptNo);
      }
      
      // Continue with PDF generation
      // console.log('Starting PDF generation...');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    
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

    // Get branch info - check for branch_id property in snake_case or camelCase
    let branchId: string | undefined;
    
    // Type to handle both snake_case and camelCase
    type StudentWithBranch = Student & { branchId?: string; branch_id?: string };
    const studentWithBranch = student as StudentWithBranch;
    
    // First check for camelCase branchId
    if (studentWithBranch.branchId) {
        branchId = studentWithBranch.branchId;
    }
    // Then check for snake_case branch_id
    else if (studentWithBranch.branch_id) {
        branchId = studentWithBranch.branch_id;
    }
    
    const branch = branchId ? branches.find(b => b.id === branchId) : undefined;

    
    // Receipt data
    const branchName = branch ? branch.name : '';
    
    // Calculate fees
    const annualFee = student.distanceFromEndpoint && student.distanceFromEndpoint > 0
      ? calculateDistanceBasedFee(student.distanceFromEndpoint)
      : student.annualFee;
    const amountPaid = student.totalPaid;
    const pendingAmount = Math.max(annualFee - amountPaid, 0);
    const amountInWords = numberToWords(Math.floor(amountPaid)) + ' Rupees Only';
    
    // Get route and bus info
    const route = student.assignedRouteId ? routes.find(r => r.id === student.assignedRouteId) : null;
    const bus = student.assignedBusId ? buses.find(b => b.id === student.assignedBusId) : null;
    
    // Prepare student details rows - only include non-empty fields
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
        right: 'Bus No:', rightValue: bus ? bus.busId : 'Not Assigned'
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
    doc.text(`Receipt No: ${receiptNo}`, 15, y);
    doc.text(`Date: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`, 150, y);
    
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
      ['Annual Transport Fee', annualFee.toLocaleString('en-IN')],
      ['Amount Paid', amountPaid.toLocaleString('en-IN')],
      ['Pending Amount', pendingAmount.toLocaleString('en-IN')]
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
      
      if (index === 1) {
        // Highlight paid amount row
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
    doc.text('Payment Mode: Cash/Online Transfer', startX, y);
    doc.text(`Transaction Date: ${new Date().toLocaleDateString('en-IN')}`, startX + 100, y);
    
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
    // console.log('About to save PDF...');
    doc.save(`Transport_Receipt_${student.studentId}_${new Date().getTime()}.pdf`);
    // console.log('PDF saved successfully');
    
    toast({
      title: "Success",
      description: `Receipt generated successfully! Receipt number: ${receiptNo}`,
    });
    } catch (error) {
      // console.error('Error generating receipt:', error);
      toast({
        title: "Error",
        description: "Failed to generate receipt",
        variant: "destructive",
      });
    }
  };

  // Map students for export and table: add branchName
  const exportStudents = filteredStudents.map(student => {
    const branch = student.branchId ? branches.find(b => b.id === student.branchId) : null;
    const feeSlab = feeSlabs.find(fs => fs.id === student.feeSlabId);
    const feeSlabName = feeSlab ? feeSlab.minDistance + '-' + feeSlab.maxDistance + ' km' : 'Not Assigned';
    const route = student.assignedRouteId ? routes.find(r => r.id === student.assignedRouteId) : null;
    const bus = student.assignedBusId ? buses.find(b => b.id === student.assignedBusId) : null;
    return {
      ...student,
      branchName: branch ? branch.name : 'Not Assigned',
      feeSlabName: feeSlabName,
      busName: bus ? `${bus.busId} - ${bus.driverName}` : 'Not Assigned',
      routeName: route ? route.name : 'Not Assigned',
      emergencyContactName: student.emergencyContact?.name || '',
      emergencyContactPhone: student.emergencyContact?.phone || '',
      emergencyContactRelationship: student.emergencyContact?.relationship || '',
    };
  });


  const columns = [
    {
      key: 'studentId',
      header: 'Student ID',
      sortable: true,
      className: 'w-[80px]',
      render: (value: string) => (
        <span className="font-mono text-sm whitespace-nowrap">{value}</span>
      )
    },
    {
      key: 'fullName',
      header: 'Full Name',
      sortable: true,
      className: 'w-[150px]',
      render: (value: string) => (
        <span className="font-medium whitespace-nowrap">{value}</span>
      )
    },
    {
      key: 'branchName',
      header: 'Branch',
      sortable: true,
      className: 'w-[120px]',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
          value !== 'Not Assigned' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {value}
        </span>
      )
    },
    {
      key: 'class',
      header: 'Class',
      sortable: true,
      className: 'w-[90px]',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
          value === 'junior inter' ? 'bg-purple-100 text-purple-800'
          : value === 'senior inter' ? 'bg-indigo-100 text-indigo-800'
          : 'bg-blue-100 text-blue-800'
        }`}>
          {value === 'junior inter'
            ? 'Jr. Inter'
            : value === 'senior inter'
            ? 'Sr. Inter'
            : value.charAt(0).toUpperCase() + value.slice(1)}
        </span>
      )
    },
    {
      key: 'academicYear',
      header: 'Academic Year',
      sortable: true,
      className: 'w-[120px]',
      render: (value: string) => (
        <span className="px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap bg-orange-100 text-orange-800">
          {value}
        </span>
      )
    },
    {
      key: 'email',
      header: 'Email',
      className: 'w-[200px]',
      render: (value: string) => (
        <span className="text-gray-600 whitespace-nowrap">{value ? value : 'N/A'}</span>
      )
    },
    {
      key: 'phone',
      header: 'Phone',
      className: 'w-[120px]',
      render: (value: string) => (
        <span className="text-gray-600 whitespace-nowrap">{value}</span>
      )
    },
    {
      key: 'routeName',
      header: 'Route',
      className: 'w-[120px]',
      render: (value: string | null) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
          value && value !== 'Not Assigned' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {value || 'Not Assigned'}
        </span>
      )
    },
    {
      key: 'pickupLocation',
      header: 'Pickup Location',
      className: 'w-[150px]',
      render: (value: string | undefined) => (
        <span className="text-gray-600 text-sm whitespace-nowrap">
          {value || 'Not specified'}
        </span>
      )
    },
    
    {
      key: 'feeSlabName',
      header: 'Fee Slab',
      sortable: true,
      className: 'w-[120px]',
      render: (value: string | null) => (
        <span className="text-gray-700 font-medium whitespace-nowrap">
          {value || 'Not Assigned'}
        </span>
      )
    },
    {
      key: 'busName',
      header: 'Bus',
      className: 'w-[150px]',
      render: (value: string | null) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
          value && value !== 'Not Assigned' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {value || 'Not Assigned'}
        </span>
      )
    },
    {
      key: 'createdAt',
      header: 'Joining Date',
      sortable: true,
      className: 'w-[120px]',
      render: (value: string) => (
        <span className="text-gray-700 text-sm whitespace-nowrap">{new Date(value).toLocaleDateString()}</span>
      )
    },
    
    {
      key: 'annualFee',
      header: 'Annual Fee',
      sortable: true,
      className: 'w-[100px]',
      render: (value: number) => (
        <span className="font-medium text-green-600">₹{value.toLocaleString()}</span>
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
      header: 'Pending (Annual)',
      sortable: true,
      className: 'w-[120px]',
      render: (_: number, student: Student) => {
        let annualFee = student.annualFee;
        // Priority: feeSlabId > distanceFromEndpoint > default value
        if (student.feeSlabId) {
          const feeSlab = feeSlabs.find(fs => fs.id === student.feeSlabId);
          if (feeSlab) {
            annualFee = feeSlab.annualFee;
          }
        } else if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
          annualFee = calculateDistanceBasedFee(student.distanceFromEndpoint);
        }
        const pending = Math.max(student.annualFee - student.totalPaid, 0);
        return (
          <span className={`font-medium ${pending > 0 ? 'text-red-600' : 'text-green-600'}`}>
            {pending === 0 ? 'Paid' : `₹${Math.round(pending).toLocaleString()}`}
          </span>
        );
      }
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      className: 'w-[100px]',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {value}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'w-[180px]',
      render: (_: unknown, student: Student) => (
        <div className="flex space-x-2">
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleViewTransactions(student)}
            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            title="View Transactions"
          >
            <Receipt className="h-4 w-4" />
          </CustomButton>
          {user?.role !== 'admin' && (
            <>
              <CustomButton
                variant="ghost"
                size="sm"
                onClick={() => handleRecordPayment(student)}
                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                title="Record Payment"
              >
                <CreditCard className="h-4 w-4" />
              </CustomButton>
              <CustomButton
                variant="ghost"
                size="sm"
                onClick={() => handleEditStudent(student)}
              >
                <Edit className="h-4 w-4" />
              </CustomButton>
              {/* Only show delete for super_admin and admin, not for branch_manager */}
              {(user?.role === 'super_admin') && (
                <CustomButton
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteStudent(student.id)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  title="Delete Student"
                >
                  <Trash2 className="h-4 w-4" />
                </CustomButton>
              )}
            </>
          )}
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleDownloadReceipt(student)}
            className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
            title="Download Receipt"
            disabled={student.totalPaid <= 0}
          >
            <FileText className="h-4 w-4" />
          </CustomButton>
        </div>
      )
    },
  ];

  if (studentsLoading) {
    return <div className="flex justify-center items-center h-64">Loading students...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-gray-600 mt-1">Manage student information and route assignments</p>
        </div>
        <div className="flex space-x-3">
          <CustomButton variant="outline" onClick={() => setIsBulkUploadOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Bulk Upload
          </CustomButton>
          {user?.role !== 'admin' && (
            <CustomButton onClick={handleAddStudent}>
              <Plus className="h-4 w-4 mr-2" />
              Add Student
            </CustomButton>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 xl:grid-cols-${user?.role === 'admin' || user?.role === 'super_admin' ? '6' : '5'} gap-4`}>
        {/* <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 xl:grid-cols-${user?.role === 'admin' || user?.role === 'super_admin' ? '6' : '5'} gap-4`}> */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search students..."
              className="pl-10 input-field"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <RadixSelect.Root
            value={statusFilter}
            onValueChange={value => setStatusFilter(value)}
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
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
                    value="active"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Active</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="inactive"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Inactive</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="pending_payment"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Pending Payment</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>

          <RadixSelect.Root
            value={routeFilter}
            onValueChange={value => setRouteFilter(value)}
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              aria-label="Route Filter"
            >
              <RadixSelect.Value placeholder="All Routes" />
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
                    <RadixSelect.ItemText>All Routes</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="unassigned"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Unassigned</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  {routes.map(route => (
                    <RadixSelect.Item
                      key={route.id}
                      value={route.id}
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>{route.name}</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                  ))}
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>

          <RadixSelect.Root
            value={busFilter}
            onValueChange={value => setBusFilter(value)}
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              aria-label="Bus Filter"
            >
              <RadixSelect.Value placeholder="All Buses" />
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
                    <RadixSelect.ItemText>All Buses</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="unassigned"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Unassigned</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  {buses.map(bus => (
                    <RadixSelect.Item
                      key={bus.id}
                      value={bus.id}
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>{bus.busId} - {bus.driverName}</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                  ))}
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>

          {(user?.role === 'super_admin' || user?.role === 'admin') && (
            <RadixSelect.Root
              value={branchFilter}
              onValueChange={value => setBranchFilter(value)}
            >
              <RadixSelect.Trigger
                className="input-field flex items-center justify-between"
                aria-label="Branch Filter"
              >
                <RadixSelect.Value placeholder="All Branches" />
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
                      <RadixSelect.ItemText>All Branches</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                    <RadixSelect.Item
                      value="unassigned"
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>Unassigned</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                    {branches.map(branch => (
                      <RadixSelect.Item
                        key={branch.id}
                        value={branch.id}
                        className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                      >
                        <RadixSelect.ItemText>{branch.name}</RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto">
                          <CheckIcon />
                        </RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                    ))}
                  </RadixSelect.Viewport>
                </RadixSelect.Content>
              </RadixSelect.Portal>
            </RadixSelect.Root>
          )}

          <div className="flex items-center text-sm text-gray-600">
            <span className="font-medium mr-2">Total Students:</span>
            <span>{filteredStudents.length}</span>
          </div>
        </div>
      </div>

      <DataTable
        data={exportStudents}
        columns={columns}
        emptyMessage="No students found"
        downloadFilename="students"
        showDownload={true}
        pageSize={25}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingStudent ? 'Edit Student' : 'Add New Student'}
        size="lg"
      >
        <StudentForm
          student={editingStudent}
          onClose={handleCloseModal}
            />
      </Modal>

      <Modal
        isOpen={isPaymentModalOpen}
        onClose={handleClosePaymentModal}
        title="Record Payment"
        size="lg"
      >
        <PaymentForm
          preSelectedStudent={selectedStudentForPayment}
          onClose={handleClosePaymentModal}    />
      </Modal>

      <Modal
        isOpen={isInstallmentModalOpen}
        onClose={handleCloseInstallmentModal}
        title="Pay Installment"
        size="lg"
      >
        {selectedStudentForInstallment && (
          <InstallmentPaymentForm
            student={selectedStudentForInstallment}
            onClose={handleCloseInstallmentModal}
          />
        )}
      </Modal>

      <Modal
        isOpen={isTransactionsModalOpen}
        onClose={handleCloseTransactionsModal}
        title="Student Transactions"
        size="xl"
      >
        {selectedStudentForTransactions && (
          <StudentTransactions
            student={selectedStudentForTransactions}
            onClose={handleCloseTransactionsModal}         />
        )}
      </Modal>

      <Modal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        title="Bulk Upload Students"
        size="lg"
      >
        <CSVUpload
          onUpload={handleBulkUpload}
          templateHeaders={csvTemplateHeaders}
          entityType="students"
          onClose={() => setIsBulkUploadOpen(false)}
        />
      </Modal>
    </div>
  );
};

export default Students;
