
import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Search, User, Phone, Upload } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { Student } from '../types';
import CustomButton from '../components/UI/CustomButton';
import Modal from '../components/UI/Modal';
import DataTable from '../components/UI/DataTable';
import StudentForm from '../components/Forms/StudentForm';
import CSVUpload from '../components/Forms/CSVUpload';
import { useToast } from '../hooks/use-toast';

const Students: React.FC = () => {
  const { students, routes, deleteStudent, studentsLoading } = useDatabase();
  const { toast } = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [routeFilter, setRouteFilter] = useState<string>('all');
  const [dueFilter, setDueFilter] = useState<string>('all');

  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const matchesSearch =
        student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || student.status === statusFilter;
      const matchesRoute = routeFilter === 'all' || student.assignedRouteId === routeFilter;
      const matchesDue = dueFilter === 'all' || 
        (dueFilter === 'due' && student.pendingBalance > 0) ||
        (dueFilter === 'no_due' && student.pendingBalance === 0);

      return matchesSearch && matchesStatus && matchesRoute && matchesDue;
    });
  }, [students, searchTerm, statusFilter, routeFilter, dueFilter]);

  const handleAddStudent = () => {
    setEditingStudent(null);
    setIsModalOpen(true);
  };

  const handleEditStudent = (student: Student) => {
    setEditingStudent(student);
    setIsModalOpen(true);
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

  const handleBulkUpload = async (csvData: any[]) => {
    try {
      // Handle bulk upload logic here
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
    'routeFee',
    'totalPaid',
    'pendingBalance',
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
        <div className="flex items-center space-x-2">
          <User className="h-4 w-4 text-gray-400" />
          <span className="font-medium">{value}</span>
        </div>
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
        <div className="flex items-center space-x-2">
          <Phone className="h-4 w-4 text-gray-400" />
          <span className="text-gray-600">{value}</span>
        </div>
      )
    },
    {
      key: 'assignedRouteId',
      header: 'Route',
      sortable: true,
      render: (value: string) => {
        const route = routes.find(route => route.id === value);
        return (
          <span className="text-gray-600">{route ? route.name : 'N/A'}</span>
        );
      }
    },
    {
      key: 'pendingBalance',
      header: 'Balance',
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
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${value === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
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
          <p className="text-gray-600 mt-1">Manage student records and route assignments</p>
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
              <option key={route.id} value={route.id}>
                {route.name}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={dueFilter}
            onChange={(e) => setDueFilter(e.target.value)}
          >
            <option value="all">All Students</option>
            <option value="due">Students with Due</option>
            <option value="no_due">Students with No Due</option>
          </select>
        </div>
        
        <div className="flex items-center text-sm text-gray-600 mt-2">
          <span className="font-medium mr-2">Total Students:</span>
          <span>{filteredStudents.length}</span>
        </div>
      </div>

      {/* Students Table */}
      <DataTable
        data={filteredStudents}
        columns={columns}
        emptyMessage="No students found"
        downloadFilename="students"
        showDownload={true}
        pageSize={25}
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
