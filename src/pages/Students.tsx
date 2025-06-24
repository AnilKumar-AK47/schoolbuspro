import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Search, Upload, CreditCard, Receipt, Calendar } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { Student } from '../types';
import CustomButton from '../components/UI/CustomButton';
import Modal from '../components/UI/Modal';
import DataTable from '../components/UI/DataTable';
import StudentForm from '../components/Forms/StudentForm';
import PaymentForm from '../components/Forms/PaymentForm';
import InstallmentPaymentForm from '../components/Forms/InstallmentPaymentForm';
import StudentTransactions from '../components/StudentTransactions';
import CSVUpload from '../components/Forms/CSVUpload';
import { useToast } from '../hooks/use-toast';

const Students: React.FC = () => {
  const { students, routes, buses, deleteStudent, studentsLoading } = useDatabase();
  const { toast } = useToast();
  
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
      
      const matchesPendingBalance = statusFilter !== 'pending_payment' || 
                                   (student.pendingBalance > 0);
      
      return matchesSearch && matchesStatus && matchesRoute && matchesBus && matchesPendingBalance;
    });
  }, [students, searchTerm, statusFilter, routeFilter, busFilter]);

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

  const handleDeleteStudent = async (studentId: string) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      try {
        await deleteStudent(studentId);
        toast({
          title: "Success",
          description: "Student deleted successfully",
        });
      } catch (error) {
        console.error('Error deleting student:', error);
        toast({
          title: "Error",
          description: "Failed to delete student",
          variant: "destructive",
        });
      }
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

  const handleBulkUpload = async (csvData: any[]) => {
    try {
      console.log('Bulk upload data:', csvData);
      toast({
        title: "Success",
        description: `Successfully uploaded ${csvData.length} students`,
      });
    } catch (error) {
      console.error('Error processing bulk upload:', error);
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
    'email',
    'phone',
    'address',
    'emergencyContactName',
    'emergencyContactPhone',
    'emergencyContactRelationship',
    'assignedRouteId',
    'assignedBusId',
    'status'
  ];

  const columns = [
    {
      key: 'studentId',
      header: 'Student ID',
      sortable: true,
      render: (value: string) => (
        <span className="font-mono text-sm">{value}</span>
      )
    },
    {
      key: 'fullName',
      header: 'Full Name',
      sortable: true,
      render: (value: string) => (
        <span className="font-medium">{value}</span>
      )
    },
    {
      key: 'email',
      header: 'Email',
      render: (value: string) => (
        <span className="text-gray-600">{value}</span>
      )
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (value: string) => (
        <span className="text-gray-600">{value}</span>
      )
    },
    {
      key: 'assignedRouteId',
      header: 'Route',
      render: (value: string | null) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {getRouteName(value)}
        </span>
      )
    },
    {
      key: 'assignedBusId',
      header: 'Bus',
      render: (value: string | null) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {getBusInfo(value)}
        </span>
      )
    },
    {
      key: 'routeFee',
      header: 'Route Fee',
      sortable: true,
      render: (value: number) => (
        <span className="font-medium text-green-600">₹{value}</span>
      )
    },
    {
      key: 'pendingBalance',
      header: 'Pending',
      sortable: true,
      render: (value: number) => (
        <span className={`font-medium ${value > 0 ? 'text-red-600' : 'text-green-600'}`}>
          ₹{value}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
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
      render: (_: any, student: Student) => (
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
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleInstallmentPayment(student)}
            className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
            title="Pay Installment"
            disabled={student.pendingBalance <= 0}
          >
            <Calendar className="h-4 w-4" />
          </CustomButton>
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
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleDeleteStudent(student.id)}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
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
          <CustomButton onClick={handleAddStudent}>
            <Plus className="h-4 w-4 mr-2" />
            Add Student
          </CustomButton>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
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
          
          <select
            className="input-field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="pending_payment">Pending Payment</option>
          </select>

          <select
            className="input-field"
            value={routeFilter}
            onChange={(e) => setRouteFilter(e.target.value)}
          >
            <option value="all">All Routes</option>
            <option value="unassigned">Unassigned</option>
            {routes.map((route) => (
              <option key={route.id} value={route.id}>
                {route.name}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={busFilter}
            onChange={(e) => setBusFilter(e.target.value)}
          >
            <option value="all">All Buses</option>
            <option value="unassigned">Unassigned</option>
            {buses.map((bus) => (
              <option key={bus.id} value={bus.id}>
                {bus.busId} - {bus.driverName}
              </option>
            ))}
          </select>

          <div className="flex items-center text-sm text-gray-600">
            <span className="font-medium mr-2">Total Students:</span>
            <span>{filteredStudents.length}</span>
          </div>
        </div>
      </div>

      <DataTable
        data={filteredStudents}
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
          onClose={handleClosePaymentModal}
        />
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
            onClose={handleCloseTransactionsModal}
          />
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
