import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Search, Filter, CreditCard, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Student } from '../types';
import CustomButton from '../components/UI/CustomButton';
import { Button } from '../components/ui/button';
import Modal from '../components/UI/Modal';
import DataTable from '../components/UI/DataTable';
import StudentForm from '../components/Forms/StudentForm';
import PaymentForm from '../components/Forms/PaymentForm';
import CSVUpload from '../components/Forms/CSVUpload';

const Students: React.FC = () => {
  const { state, dispatch } = useApp();
  const { students, routes } = state;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [paymentStudent, setPaymentStudent] = useState<Student | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [routeFilter, setRouteFilter] = useState<string>('all');

  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const matchesSearch = student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           student.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           student.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || student.status === statusFilter;
      const matchesRoute = routeFilter === 'all' || student.assignedRouteId === routeFilter;
      
      return matchesSearch && matchesStatus && matchesRoute;
    });
  }, [students, searchTerm, statusFilter, routeFilter]);

  const handleAddStudent = () => {
    setEditingStudent(null);
    setIsModalOpen(true);
  };

  const handleEditStudent = (student: Student) => {
    setEditingStudent(student);
    setIsModalOpen(true);
  };

  const handleDeleteStudent = (studentId: string) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      dispatch({ type: 'DELETE_STUDENT', payload: studentId });
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingStudent(null);
  };

  const handleCapturePayment = (student: Student) => {
    setPaymentStudent(student);
    setIsPaymentModalOpen(true);
  };

  const handleClosePaymentModal = () => {
    setIsPaymentModalOpen(false);
    setPaymentStudent(null);
  };

  const getRouteName = (routeId: string | null) => {
    if (!routeId) return 'No Route Assigned';
    const route = routes.find(r => r.id === routeId);
    return route ? route.name : 'Unknown Route';
  };

  const handleBulkUpload = async (csvData: any[]) => {
    try {
      const studentsToAdd: Student[] = csvData.map(row => {
        const assignedRoute = routes.find(r => r.name === row.routeName || r.routeId === row.routeId);
        const routeFee = assignedRoute ? assignedRoute.monthlyFee : 0;
        
        return {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          fullName: row.fullName,
          studentId: row.studentId,
          email: row.email,
          phone: row.phone,
          address: row.address || '',
          emergencyContact: {
            name: row.emergencyContactName || '',
            phone: row.emergencyContactPhone || '',
            relationship: row.emergencyContactRelationship || '',
          },
          assignedRouteId: assignedRoute?.id || null,
          routeFee,
          totalPaid: 0,
          pendingBalance: routeFee,
          status: (row.status as 'active' | 'inactive') || 'active',
          routeChangeHistory: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      });

      studentsToAdd.forEach(student => {
        dispatch({ type: 'ADD_STUDENT', payload: student });
      });

      console.log(`Successfully uploaded ${studentsToAdd.length} students`);
    } catch (error) {
      console.error('Error processing bulk upload:', error);
      throw error;
    }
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
    'routeName',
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
      sortable: true,
      render: (value: string) => (
        <span className="text-gray-600">{value}</span>
      )
    },
    {
      key: 'assignedRouteId',
      header: 'Assigned Route',
      render: (value: string | null) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {getRouteName(value)}
        </span>
      )
    },
    {
      key: 'routeFee',
      header: 'Monthly Fee',
      sortable: true,
      render: (value: number) => (
        <span className="font-medium">₹{value}</span>
      )
    },
    {
      key: 'pendingBalance',
      header: 'Pending Balance',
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
            onClick={() => handleEditStudent(student)}
          >
            <Edit className="h-4 w-4" />
          </CustomButton>
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleCapturePayment(student)}
            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            title="Capture Payment"
          >
            <CreditCard className="h-4 w-4" />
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-gray-600 mt-1">Manage student profiles and route assignments</p>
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

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
          </select>
          
          <select
            className="input-field"
            value={routeFilter}
            onChange={(e) => setRouteFilter(e.target.value)}
          >
            <option value="all">All Routes</option>
            {routes.map(route => (
              <option key={route.id} value={route.id}>{route.name}</option>
            ))}
          </select>
          
          <Button variant="outline" className="flex items-center">
            <Filter className="h-4 w-4 mr-2" />
            Advanced Filters
          </Button>
        </div>
      </div>

      {/* Students Table */}
      <DataTable
        data={filteredStudents}
        columns={columns}
        emptyMessage="No students found"
        pageSize={50}
        showPagination={true}
      />

      {/* Add/Edit Student Modal */}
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

      {/* Payment Capture Modal */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={handleClosePaymentModal}
        title={`Capture Payment - ${paymentStudent?.fullName}`}
        size="lg"
      >
        <PaymentForm
          preSelectedStudent={paymentStudent}
          onClose={handleClosePaymentModal}
        />
      </Modal>

      {/* Bulk Upload Modal */}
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
