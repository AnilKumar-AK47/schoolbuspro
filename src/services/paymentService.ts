import { Payment, Student } from '../types';

export const calculateInstallments = (student: Student): InstallmentOption[] => {
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  
  const installments: InstallmentOption[] = [];
  
  // Calculate monthly installments based on route fee
  if (student.annualFee > 0) {
    // Current month installment
    const currentMonthInstallment = {
      id: `${student.id}-${currentYear}-${currentMonth}`,
      month: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`,
      amount: student.annualFee,
      type: 'monthly' as const,
      dueDate: new Date(currentYear, currentMonth, 10), // Due on 10th of each month
      status: student.pendingBalance >= student.annualFee ? 'pending' as const : 'paid' as const
    };
    
    installments.push(currentMonthInstallment);
    
    // Next month installment (if current month is paid or partially paid)
    const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
    const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
    
    const nextMonthInstallment = {
      id: `${student.id}-${nextYear}-${nextMonth}`,
      month: `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}`,
      amount: student.annualFee,
      type: 'monthly' as const,
      dueDate: new Date(nextYear, nextMonth, 10),
      status: 'upcoming' as const
    };
    
    installments.push(nextMonthInstallment);
  }
  
  return installments;
};

export interface InstallmentOption {
  id: string;
  month: string;
  amount: number;
  type: 'monthly' | 'partial';
  dueDate: Date;
  status: 'pending' | 'paid' | 'upcoming' | 'overdue';
}

export const getInstallmentStatus = (dueDate: Date, pendingBalance: number, installmentAmount: number): InstallmentOption['status'] => {
  const today = new Date();
  
  if (pendingBalance <= 0) return 'paid';
  if (dueDate > today) return 'upcoming';
  if (dueDate <= today && pendingBalance >= installmentAmount) return 'overdue';
  return 'pending';
};
