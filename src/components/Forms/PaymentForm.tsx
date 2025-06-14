import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../hooks/useDatabase';
import { Payment, Student } from '../../types';
import CustomButton from '../UI/CustomButton';
import { useToast } from '../../hooks/use-toast';

interface PaymentFormProps {
  preSelectedStudent?: Student | null;
  onClose: () => void;
}

const PaymentForm: React.FC<PaymentFormProps> = ({ preSelectedStudent, onClose }) => {
  const { students, routes, createPayment, updateStudent } = useDatabase();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    studentId: preSelectedStudent?.id || '',
    amount: 0,
    paymentMethod: 'online' as 'online' | 'cash' | 'bank_transfer' | 'check',
    description: '',
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (preSelectedStudent) {
      setFormData(prev => ({
        ...prev,
        studentId: preSelectedStudent.id,
      }));
    }
  }, [preSelectedStudent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const selectedStudent = students.find(s => s.id === formData.studentId);
      if (!selectedStudent) {
        toast({
          title: "Error",
          description: "Please select a student",
          variant: "destructive",
        });
        return;
      }

      const route = routes.find(r => r.id === selectedStudent.assignedRouteId);

      const payment: Omit<Payment, 'id' | 'createdAt'> = {
        transactionId: `TXN${Date.now()}`,
        studentId: formData.studentId,
        studentName: selectedStudent.fullName,
        amount: formData.amount,
        paymentDate: new Date().toISOString(),
        paymentMethod: formData.paymentMethod,
        routeId: selectedStudent.assignedRouteId || '',
        routeFee: route?.monthlyFee || 0,
        status: 'completed',
        description: formData.description || 'Payment recorded by admin',
      };

      await createPayment(payment);

      // Update student's pending balance and total paid
      const newPendingBalance = Math.max(0, selectedStudent.pendingBalance - formData.amount);
      const newTotalPaid = selectedStudent.totalPaid + formData.amount;

      await updateStudent({
        id: selectedStudent.id,
        data: {
          pendingBalance: newPendingBalance,
          totalPaid: newTotalPaid,
        }
      });

      toast({
        title: "Success",
        description: "Payment recorded successfully",
      });

      onClose();
    } catch (error) {
      console.error('Error recording payment:', error);
      toast({
        title: "Error",
        description: "Failed to record payment",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'amount' ? parseFloat(value) || 0 : value
    }));
  };

  const selectedStudent = students.find(s => s.id === formData.studentId);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label htmlFor="studentId" className="block text-sm font-medium text-claude-700 mb-1">
            Select Student *
          </label>
          <select
            id="studentId"
            name="studentId"
            required
            className="input-field"
            value={formData.studentId}
            onChange={handleChange}
            disabled={!!preSelectedStudent}
          >
            <option value="">Choose a student...</option>
            {students.filter(student => student.status === 'active').map(student => (
              <option key={student.id} value={student.id}>
                {student.fullName} (ID: {student.studentId}) - Balance: ₹{student.pendingBalance}
              </option>
            ))}
          </select>
        </div>

        {selectedStudent && (
          <div className="md:col-span-2 bg-claude-50 border border-claude-200 rounded-lg p-4">
            <h3 className="text-sm font-medium text-claude-900 mb-2">Student Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="font-medium text-claude-700">Route Fee:</p>
                <p className="text-claude-600">₹{selectedStudent.routeFee}/month</p>
              </div>
              <div>
                <p className="font-medium text-claude-700">Total Paid:</p>
                <p className="text-success-600">₹{selectedStudent.totalPaid}</p>
              </div>
              <div>
                <p className="font-medium text-claude-700">Pending Balance:</p>
                <p className="text-danger-600">₹{selectedStudent.pendingBalance}</p>
              </div>
            </div>
          </div>
        )}

        <div>
          <label htmlFor="amount" className="block text-sm font-medium text-claude-700 mb-1">
            Payment Amount (₹) *
          </label>
          <input
            type="number"
            id="amount"
            name="amount"
            required
            min="0.01"
            step="0.01"
            className="input-field"
            value={formData.amount}
            onChange={handleChange}
            placeholder="Enter payment amount"
          />
        </div>

        <div>
          <label htmlFor="paymentMethod" className="block text-sm font-medium text-claude-700 mb-1">
            Payment Method *
          </label>
          <select
            id="paymentMethod"
            name="paymentMethod"
            required
            className="input-field"
            value={formData.paymentMethod}
            onChange={handleChange}
          >
            <option value="online">Online Payment</option>
            <option value="cash">Cash</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="check">Check</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-claude-700 mb-1">
          Description (Optional)
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          className="input-field"
          value={formData.description}
          onChange={handleChange}
          placeholder="Enter payment description or notes..."
        />
      </div>

      {selectedStudent && formData.amount > 0 && (
        <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-primary-800 mb-2">Payment Summary</h3>
          <div className="text-sm text-primary-700">
            <p>Student: <strong>{selectedStudent.fullName}</strong></p>
            <p>Payment Amount: <strong>₹{formData.amount}</strong></p>
            <p>New Balance: <strong>₹{Math.max(0, selectedStudent.pendingBalance - formData.amount)}</strong></p>
          </div>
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
          disabled={!formData.studentId || formData.amount <= 0}
        >
          Record Payment
        </CustomButton>
      </div>
    </form>
  );
};

export default PaymentForm;
