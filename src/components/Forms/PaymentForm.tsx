import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../hooks/useDatabase';
import { Payment, Student } from '../../types';
import CustomButton from '../ui/CustomButton';
import { useToast } from '../../hooks/use-toast';
import { calculateDistanceBasedFee, getMonthlyFeeFromAnnual, formatClassName } from '../../lib/utils';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';
import { useAuthContext } from '../Auth/AuthContext';

interface PaymentFormProps {
  preSelectedStudent?: Student | null;
  onClose: () => void;
  

}

// Helper to get annual fee for a student
const getStudentAnnualFee = (student: Student): number => {
  if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
    return calculateDistanceBasedFee(student.distanceFromEndpoint);
  }
  return student.annualFee;
};

// Helper to get correct annual pending for a student
const getStudentAnnualPending = (student: Student): number => {
  const annualFee = getStudentAnnualFee(student);
  return Math.max(annualFee - student.totalPaid, 0);
};

const PaymentForm: React.FC<PaymentFormProps> = ({ preSelectedStudent, onClose }) => {
  const { students, routes, createPayment, updateStudent } = useDatabase();
  const { toast } = useToast();
  const { profile } = useAuthContext();
  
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
    if (profile?.role === 'admin') {
      toast({
        title: 'Permission Denied',
        description: 'Admins are not allowed to record payments.',
        variant: 'destructive',
      });
      return;
    }

    const selectedStudent = students.find(s => s.id === formData.studentId);
    if (!selectedStudent) {
      toast({
        title: "Error",
        description: "Please select a student",
        variant: "destructive",
      });
      return;
    }

    // Validate payment amount against pending balance
    const pendingBalance = getStudentAnnualPending(selectedStudent);
    if (formData.amount > pendingBalance) {
      toast({
        title: "Invalid Payment Amount",
        description: `Payment amount (₹${formData.amount.toLocaleString()}) cannot exceed pending balance (₹${pendingBalance.toLocaleString()})`,
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const route = routes.find(r => r.id === selectedStudent.assignedRouteId);
      
      // Calculate annual fee based on distance
      let annualFee = 0;
      if (selectedStudent.distanceFromEndpoint && selectedStudent.distanceFromEndpoint > 0) {
        annualFee = calculateDistanceBasedFee(selectedStudent.distanceFromEndpoint);
      }

      const payment: Omit<Payment, 'id' | 'createdAt'> = {
        transactionId: `TXN${Date.now()}`,
        receiptNumber: `REC/${new Date().getFullYear()}/${selectedStudent.studentId}/${Date.now().toString().slice(-6)}`,
        studentId: formData.studentId,
        studentName: selectedStudent.fullName,
        amount: formData.amount,
        paymentDate: new Date().toISOString(),
        paymentMethod: formData.paymentMethod,
        routeId: selectedStudent.assignedRouteId ? selectedStudent.assignedRouteId : null,
        annualFee: getMonthlyFeeFromAnnual(annualFee),
        organizationId: profile?.organizationId || '',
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
  const pendingBalance = selectedStudent ? getStudentAnnualPending(selectedStudent) : 0;
  const isAmountExceedingPending = formData.amount > pendingBalance;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label htmlFor="studentId" className="block text-sm font-medium text-claude-700 mb-1">
            Select Student *
          </label>
          <RadixSelect.Root
            value={formData.studentId}
            onValueChange={value =>
              setFormData(prev => ({
                ...prev,
                studentId: value
              }))
            }
            disabled={!!preSelectedStudent}
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              id="studentId"
              aria-label="Select Student"
            >
              <RadixSelect.Value placeholder="Choose a student..." />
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
                  {students.filter(student => student.status === 'active').map(student => {
                    const distanceInfo = student.distanceFromEndpoint ? ` - ${student.distanceFromEndpoint}km` : '';
                    const annualBalance = getStudentAnnualPending(student);
                    return (
                      <RadixSelect.Item
                        key={student.id}
                        value={student.id}
                        className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                      >
                        <RadixSelect.ItemText>
                          {student.fullName} ({formatClassName(student.class)}) - ID: {student.studentId}{distanceInfo} - Annual Balance: ₹{annualBalance.toLocaleString()}
                        </RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto">
                          <CheckIcon />
                        </RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                    );
                  })}
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>
        </div>

        {selectedStudent && (
          <div className="md:col-span-2 bg-claude-50 border border-claude-200 rounded-lg p-4">
            <h3 className="text-sm font-medium text-claude-900 mb-2">Student Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="font-medium text-claude-700">Class:</p>
                <p className="text-claude-600">
                  {formatClassName(selectedStudent.class)}
                </p>
              </div>
              <div>
                <p className="font-medium text-claude-700">Annual Fee:</p>
                <p className="text-claude-600">₹{selectedStudent ? getStudentAnnualFee(selectedStudent).toLocaleString() : ''}/year</p>
              </div>
              <div>
                <p className="font-medium text-claude-700">Total Paid (Annual):</p>
                <p className="text-success-600">₹{selectedStudent ? Math.min(selectedStudent.totalPaid, getStudentAnnualFee(selectedStudent)).toLocaleString() : ''}</p>
              </div>
              <div>
                <p className="font-medium text-claude-700">Pending Balance (Annual):</p>
                <p className="text-danger-600">
                  ₹{selectedStudent ? getStudentAnnualPending(selectedStudent).toLocaleString() : ''}
                </p>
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
            className={`input-field ${isAmountExceedingPending ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
            value={formData.amount}
            onChange={handleChange}
            placeholder="Enter payment amount"
          />
          {isAmountExceedingPending && (
            <p className="text-red-600 text-sm mt-1">
              Payment amount cannot exceed pending balance (₹{pendingBalance.toLocaleString()})
            </p>
          )}
        </div>

        <div>
          <label htmlFor="paymentMethod" className="block text-sm font-medium text-claude-700 mb-1">
            Payment Method *
          </label>
          <RadixSelect.Root
            value={formData.paymentMethod}
            onValueChange={value =>
              setFormData(prev => ({
                ...prev,
                paymentMethod: value as 'online' | 'cash' | 'bank_transfer' | 'check'
              }))
            }
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              id="paymentMethod"
              aria-label="Payment Method"
            >
              <RadixSelect.Value placeholder="Select payment method" />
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
                    value="online"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Online Payment</RadixSelect.ItemText>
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
            {/* <p>New Balance: <strong>₹{Math.max(0, selectedStudent.pendingBalance - formData.amount)}</strong></p> */}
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
