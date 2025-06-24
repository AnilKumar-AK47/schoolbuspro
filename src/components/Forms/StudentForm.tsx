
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
  const { routes, buses, createStudent, updateStudent } = useDatabase();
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
    assignedBusId: '',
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
        assignedBusId: student.assignedBusId || '',
        status: student.status,
      });
    }
  }, [student]);

  const getRouteFee = (routeId: string) => {
    const route = routes.find(r => r.id === routeId);
    return route ? route.monthlyFee : 0;
  };

  const getAvailableBuses = () => {
    if (!formData.assignedRouteId) return [];
    return buses.filter(bus => 
      bus.assignedRoutes.includes(formData.assignedRouteId) && bus.status === 'active'
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const routeFee = formData.assignedRouteId ? getRouteFee(formData.assignedRouteId) : 0;
      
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
        assignedBusId: formData.assignedBusId || null,
        routeFee,
        totalPaid: student?.totalPaid || 0,
        pendingBalance: student?.pendingBalance || routeFee,
        status: formData.status,
        routeChangeHistory: student?.routeChangeHistory || [], // Add this property back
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
    setFormData(prev => {
      const newData = {
        ...prev,
        [name]: value
      };
      
      // Clear bus assignment if route changes
      if (name === 'assignedRouteId') {
        newData.assignedBusId = '';
      }
      
      return newData;
    });
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const availableBuses = getAvailableBuses();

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
            Phone *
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
        <textarea
          id="address"
          name="address"
          required
          rows={3}
          className="input-field"
          value={formData.address}
          onChange={handleTextareaChange}
          placeholder="Enter full address"
        />
      </div>

      <div className="border-t border-claude-200 pt-6">
        <h3 className="text-lg font-medium text-claude-900 mb-4">Emergency Contact</h3>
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
            <select
              id="emergencyContactRelationship"
              name="emergencyContactRelationship"
              required
              className="input-field"
              value={formData.emergencyContactRelationship}
              onChange={handleChange}
            >
              <option value="">Select relationship</option>
              <option value="parent">Parent</option>
              <option value="guardian">Guardian</option>
              <option value="sibling">Sibling</option>
              <option value="relative">Relative</option>
              <option value="friend">Friend</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
      </div>

      <div className="border-t border-claude-200 pt-6">
        <h3 className="text-lg font-medium text-claude-900 mb-4">Route & Bus Assignment</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              <option value="">No route assigned</option>
              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.name} - {route.startPoint} to {route.endPoint} (₹{route.monthlyFee})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assignedBusId" className="block text-sm font-medium text-claude-700 mb-1">
              Assigned Bus
            </label>
            <select
              id="assignedBusId"
              name="assignedBusId"
              className="input-field"
              value={formData.assignedBusId}
              onChange={handleChange}
              disabled={!formData.assignedRouteId}
            >
              <option value="">No bus assigned</option>
              {availableBuses.map((bus) => (
                <option key={bus.id} value={bus.id}>
                  {bus.busId} - {bus.driverName} (Capacity: {bus.capacity})
                </option>
              ))}
            </select>
            {!formData.assignedRouteId && (
              <p className="text-xs text-gray-500 mt-1">
                Please select a route first to see available buses
              </p>
            )}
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
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>Route Fee:</strong> ₹{getRouteFee(formData.assignedRouteId)} per month
            </p>
            {formData.assignedBusId && (
              <p className="text-sm text-blue-700 mt-1">
                <strong>Bus:</strong> {buses.find(b => b.id === formData.assignedBusId)?.busId} - 
                Driver: {buses.find(b => b.id === formData.assignedBusId)?.driverName}
              </p>
            )}
          </div>
        )}
      </div>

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
