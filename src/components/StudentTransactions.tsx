import React from 'react';
import { useDatabase } from '../hooks/useDatabase';
import { FeeSlab, Student } from '../types';
import DataTable from './UI/DataTable';
import { calculateDistanceBasedFee } from '@/lib/utils';

interface StudentTransactionsProps {
  student: Student;
  onClose: () => void;
  // feeSlabs: FeeSlab[]; // ✅ Add this

}

const StudentTransactions: React.FC<StudentTransactionsProps> = ({ student, onClose }) => {
  const { payments } = useDatabase();

  const studentPayments = payments.filter(payment => payment.studentId === student.id);

  const columns = [
    {
      key: 'receiptNumber',
      header: 'Receipt Number',
      render: (value: string) => (
        <span className="font-mono text-sm text-green-700 bg-green-50 px-2 py-1 rounded">{value}</span>
      )
    },
    {
      key: 'transactionId',
      header: 'Transaction ID',
      render: (value: string) => (
        <span className="font-mono text-sm text-blue-700 bg-blue-50 px-2 py-1 rounded">{value}</span>
      )
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      render: (value: number) => (
        <span className="font-medium text-green-600">₹{value}</span>
      )
    },
    {
      key: 'paymentDate',
      header: 'Payment Date',
      sortable: true,
      render: (value: string) => (
        <span>{new Date(value).toLocaleDateString()}</span>
      )
    },
    {
      key: 'paymentMethod',
      header: 'Method',
      render: (value: string) => (
        <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          {value.replace('_', ' ').toUpperCase()}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'completed' ? 'bg-green-100 text-green-800' : 
          value === 'pending' ? 'bg-yellow-100 text-yellow-800' :
          'bg-red-100 text-red-800'
        }`}>
          {value.toUpperCase()}
        </span>
      )
    },
    {
      key: 'description',
      header: 'Description',
      render: (value: string) => (
        <span className="text-gray-600">{value || 'N/A'}</span>
      )
    },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-claude-50 border border-claude-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-claude-900 mb-2">
          Transaction History for {student.fullName}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="font-medium text-claude-700">Student ID:</p>
            <p className="text-claude-600">{student.studentId}</p>
          </div>
          <div>
            <p className="font-medium text-claude-700">Annual Fee:</p>
            <p className="text-claude-600">
              ₹{(() => {
                let annualFee = student.annualFee;
                if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
                  annualFee = calculateDistanceBasedFee(student.distanceFromEndpoint);
                }
                return annualFee.toLocaleString();
              })()}
            </p>
          </div>
          <div>
            <p className="font-medium text-claude-700">Total Paid:</p>
            <p className="text-success-600">₹{student.totalPaid.toLocaleString()}</p>
          </div>
          <div>
            <p className="font-medium text-claude-700">Pending Balance:</p>
            <p className={(() => {
              let annualFee = student.annualFee;
              if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
                annualFee = calculateDistanceBasedFee(student.distanceFromEndpoint);
              }
              const pending = Math.max(annualFee - student.totalPaid, 0);
              return pending > 0 ? 'text-danger-600' : 'text-success-600';
            })()}>
              ₹{(() => {
                // Calculate annual fee
                let annualFee = student.annualFee;
                if (student.distanceFromEndpoint && student.distanceFromEndpoint > 0) {
                  annualFee = calculateDistanceBasedFee(student.distanceFromEndpoint);
                }
                // Calculate pending as annualFee - totalPaid
                const pending = Math.max(annualFee - student.totalPaid, 0);
                return pending.toLocaleString();
              })()}
            </p>
          </div>
        </div>
      </div>

      <DataTable
        data={studentPayments}
        columns={columns}
        emptyMessage={`No transactions found for ${student.fullName}`}
        downloadFilename={`${student.fullName.replace(' ', '_')}_transactions`}
        showDownload={true}
        pageSize={10}
      />
    </div>
  );
};

export default StudentTransactions;
