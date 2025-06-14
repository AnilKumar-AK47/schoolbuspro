
import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../hooks/useDatabase';
import { Student } from '../../types';
import CustomButton from '../UI/CustomButton';
import { useToast } from '../../hooks/use-toast';

interface StudentFormProps {
  student?: Student | null;
  onClose: () => void;
}

const StudentForm: React.FC<StudentFormProps> = ({ student, onClose }) => {
  const { routes, createStudent, updateStudent } = useDatabase();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    fullName: '',
    studentId: '',
    email: '',
    phone: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelationship: '',
    assignedRouteId: '',
    status: 'active' as 'active' | 'inactive',
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (student) {
      setFormData({
        fullName: student.fullName,
        studentId: student.studentId,
        email: student.email,
        phone: student.phone,
        address: student.address,
        emergencyContactName: student.emergencyContact.name,
        emergencyContactPhone: student.emergencyContact.phone,
        emergencyContactRelationship: student.emergencyContact.relationship,
        assignedRouteId: student.assignedRouteId || '',
        status: student.status,
      });
    }
  }, [student]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const selectedRoute = routes.find(r => r.id === formData.assignedRouteId);
      const routeFee = selectedRoute ? selectedRoute.monthlyFee : 0;

      const studentData = {
        fullName: formData.fullName,
        studentId: formData.studentId,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        emergencyContact: {
          name: formData.emergencyContactName,
          phone: formData.emergencyContactPhone,
          relationship: formData.emergencyContactRelationship,
        },
        assignedRouteId: formData.assignedRouteId || null,
        routeFee,
        totalPaid: student?.totalPaid || 0,
        pendingBalance: student?.pendingBalance || routeFee,
        status: formData.status,
        routeChangeHistory: student?.routeChangeHistory || [],
      };

      if (student) {
        await updateStudent({ id: student.id, data: studentData });
        toast({
          title: "Success",
          description: "Student updated successfully",
        });
      } else {
        await createStudent(studentData);
        toast({
          title: "Success",
          description: "Student created successfully",
        });
      }

      onClose();
    } catch (error) {
      console.error('Error saving student:', error);
      toast({
        title: "Error",
        description: "Failed to save student",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-claude-700 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            id="fullName"
            name="fullName"
            required
            className="input-field"
            value={formData.fullName}
            onChange={handleChange}
            placeholder="Enter full name"
          />
        </div>

        <div>
          <label htmlFor="studentId" className="block text-sm font-medium text-claude-700 mb-1">
            Student ID *
          </label>
          <input
            type="text"
            id="studentId"
            name="studentId"
            required
            className="input-field"
            value={formData.studentId}
            onChange={handleChange}
            placeholder="Enter student ID"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-claude-700 mb-1">
            Email *
          </label>
          <input
            type="email"
            id="email"
            name="email"
            required
            className="input-field"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter email address"
          />
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-claude-700 mb-1">
            Phone Number *
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            required
            className="input-field"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Enter phone number"
          />
        </div>
      </div>

      <div>
        <label htmlFor="address" className="block text-sm font-medium text-claude-700 mb-1">
          Address *
        </label>
        <input
          type="text"
          id="address"
          name="address"
          required
          className="input-field"
          value={formData.address}
          onChange={handleChange}
          placeholder="Enter full address"
        />
      </div>

      <div className="border-t border-claude-200 pt-4">
        <h3 className="text-sm font-medium text-claude-900 mb-3">Emergency Contact</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="emergencyContactName" className="block text-sm font-medium text-claude-700 mb-1">
              Contact Name *
            </label>
            <input
              type="text"
              id="emergencyContactName"
              name="emergencyContactName"
              required
              className="input-field"
              value={formData.emergencyContactName}
              onChange={handleChange}
              placeholder="Enter contact name"
            />
          </div>

          <div>
            <label htmlFor="emergencyContactPhone" className="block text-sm font-medium text-claude-700 mb-1">
              Contact Phone *
            </label>
            <input
              type="tel"
              id="emergencyContactPhone"
              name="emergencyContactPhone"
              required
              className="input-field"
              value={formData.emergencyContactPhone}
              onChange={handleChange}
              placeholder="Enter contact phone"
            />
          </div>

          <div>
            <label htmlFor="emergencyContactRelationship" className="block text-sm font-medium text-claude-700 mb-1">
              Relationship *
            </label>
            <input
              type="text"
              id="emergencyContactRelationship"
              name="emergencyContactRelationship"
              required
              className="input-field"
              value={formData.emergencyContactRelationship}
              onChange={handleChange}
              placeholder="e.g., Mother, Father"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="assignedRouteId" className="block text-sm font-medium text-claude-700 mb-1">
            Assigned Route
          </label>
          <select
            id="assignedRouteId"
            name="assignedRouteId"
            className="input-field"
            value={formData.assignedRouteId}
            onChange={handleChange}
          >
            <option value="">No Route Assigned</option>
            {routes.filter(route => route.status === 'active').map(route => (
              <option key={route.id} value={route.id}>
                {route.name} - ₹{route.monthlyFee}/month
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="status" className="block text-sm font-medium text-claude-700 mb-1">
            Status
          </label>
          <select
            id="status"
            name="status"
            className="input-field"
            value={formData.status}
            onChange={handleChange}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {formData.assignedRouteId && (
        <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
          <p className="text-sm text-primary-800">
            <strong>Route Fee:</strong> ₹{routes.find(r => r.id === formData.assignedRouteId)?.monthlyFee || 0}/month
          </p>
        </div>
      )}

      <div className="flex justify-end space-x-3 pt-4 border-t border-claude-200">
        <CustomButton
          type="button"
          variant="outline"
          onClick={onClose}
        >
          Cancel
        </CustomButton>
        <CustomButton
          type="submit"
          loading={loading}
        >
          {student ? 'Update Student' : 'Add Student'}
        </CustomButton>
      </div>
    </form>
  );
};

export default StudentForm;
