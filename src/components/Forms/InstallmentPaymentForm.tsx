import React, { useState } from 'react';
import { Student } from '../../types';
import { calculateInstallments, InstallmentOption } from '../../services/paymentService';
import { useDatabase } from '../../hooks/useDatabase';
import CustomButton from '../UI/CustomButton';
import { useToast } from '../../hooks/use-toast';
import { Calendar, CreditCard, AlertCircle } from 'lucide-react';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';

type PaymentMethodType = 'online' | 'cash' | 'bank_transfer' | 'check';

interface InstallmentPaymentFormProps {
  student: Student;
  onClose: () => void;
}

const InstallmentPaymentForm: React.FC<InstallmentPaymentFormProps> = ({ student, onClose }) => {
  const { createPayment, updateStudent } = useDatabase();
  const { toast } = useToast();
  
  const [selectedInstallment, setSelectedInstallment] = useState<InstallmentOption | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('online');
  const [loading, setLoading] = useState(false);

  const installments = calculateInstallments(student);
  const eligibleInstallments = installments.filter(inst => inst.status === 'pending' || inst.status === 'overdue');

  const handleInstallmentPayment = async () => {
    if (!selectedInstallment) return;

    setLoading(true);
    
    try {
      const payment = {
        transactionId: `REC/${new Date().getFullYear()}/${student.studentId}/${Date.now().toString().slice(-6)}`,
        receiptNumber: `RCPT/${new Date().getFullYear()}/${student.studentId}/${Date.now().toString().slice(-6)}`,
        studentId: student.id,
        studentName: student.fullName,
        amount: selectedInstallment.amount,
        paymentDate: new Date().toISOString(),
        paymentMethod,
        routeId: student.assignedRouteId || '',
        annualFee: student.annualFee,
        status: 'completed' as const,
        description: `Monthly installment payment for ${selectedInstallment.month}`,
      };

      await createPayment(payment);

      // Update student's pending balance
      const newPendingBalance = Math.max(0, student.pendingBalance - selectedInstallment.amount);
      const newTotalPaid = student.totalPaid + selectedInstallment.amount;

      await updateStudent({
        id: student.id,
        data: {
          pendingBalance: newPendingBalance,
          totalPaid: newTotalPaid,
        }
      });

      toast({
        title: "Success",
        description: "Installment payment recorded successfully",
      });

      onClose();
    } catch (error) {
      console.error('Error recording installment payment:', error);
      toast({
        title: "Error",
        description: "Failed to record installment payment",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: InstallmentOption['status']) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'upcoming': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-claude-50 border border-claude-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-claude-900 mb-2">
          Installment Payment for {student.fullName}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="font-medium text-claude-700">Annual Fee:</p>
            <p className="text-claude-600">₹{student.annualFee}</p>
          </div>
          <div>
            <p className="font-medium text-claude-700">Total Pending:</p>
            <p className="text-danger-600">₹{student.pendingBalance}</p>
          </div>
          <div>
            <p className="font-medium text-claude-700">Eligible Installments:</p>
            <p className="text-primary-600">{eligibleInstallments.length}</p>
          </div>
        </div>
      </div>

      {eligibleInstallments.length === 0 ? (
        <div className="text-center py-8">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No pending installments available</p>
        </div>
      ) : (
        <>
          <div>
            <h4 className="text-md font-medium text-claude-900 mb-3">Select Installment to Pay</h4>
            <div className="space-y-3">
              {eligibleInstallments.map((installment) => (
                <div
                  key={installment.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedInstallment?.id === installment.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-claude-200 hover:bg-claude-50'
                  }`}
                  onClick={() => setSelectedInstallment(installment)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <input
                        type="radio"
                        checked={selectedInstallment?.id === installment.id}
                        onChange={() => setSelectedInstallment(installment)}
                        className="text-primary-600"
                      />
                      <div>
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-claude-500" />
                          <span className="font-medium">{installment.month}</span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(installment.status)}`}>
                            {installment.status}
                          </span>
                        </div>
                        <p className="text-sm text-claude-500 mt-1">
                          Due: {installment.dueDate.toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-claude-900">₹{installment.amount}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedInstallment && (
            <div className="border-t border-claude-200 pt-6">
              <h4 className="text-md font-medium text-claude-900 mb-3">Payment Method</h4>
              <RadixSelect.Root
                value={paymentMethod}
                onValueChange={value => setPaymentMethod(value as PaymentMethodType)}
              >
                <RadixSelect.Trigger
                  className="input-field flex items-center justify-between"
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

              <div className="bg-primary-50 border border-primary-200 rounded-lg p-4 mt-4">
                <h5 className="text-sm font-medium text-primary-800 mb-2">Payment Summary</h5>
                <div className="text-sm text-primary-700">
                  <p>Installment: <strong>{selectedInstallment.month}</strong></p>
                  <p>Amount: <strong>₹{selectedInstallment.amount}</strong></p>
                  {/* <p>New Balance: <strong>₹{Math.max(0, student.pendingBalance - selectedInstallment.amount)}</strong></p> */}
                </div>
              </div>
            </div>
          )}
        </>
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
          onClick={handleInstallmentPayment}
          loading={loading}
          disabled={!selectedInstallment || eligibleInstallments.length === 0}
        >
          <CreditCard className="h-4 w-4 mr-2" />
          Pay Installment
        </CustomButton>
      </div>
    </div>
  );
};

export default InstallmentPaymentForm;
