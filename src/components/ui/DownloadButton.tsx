import React from 'react';
import { Download } from 'lucide-react';
import CustomButton from './CustomButton';

interface DownloadButtonProps {
  data: object[];
  filename: string;
  headers?: string[];
}

const DownloadButton: React.FC<DownloadButtonProps> = ({ 
  data, 
  filename, 
  headers 
}) => {
  const downloadCSV = () => {
    if (data.length === 0) {
      console.log('No data to download');
      return;
    }

    // Prefer name columns over id columns for export
    let csvHeaders = headers || Object.keys(data[0]);
    const preferredNames = [
      { id: 'branchId', name: 'branchName' },
      { id: 'assignedBusId', name: 'busName' },
      { id: 'assignedRouteId', name: 'routeName' },
      { id: 'feeSlabId', name: 'feeSlabName' },
    ];
    preferredNames.forEach(({ id, name }) => {
      if (csvHeaders.includes(id) && csvHeaders.includes(name)) {
        csvHeaders = csvHeaders.filter(h => h !== id); // remove id if name exists
      }
    });

    // Create CSV content
    const csvContent = [
      csvHeaders.join(','),
      ...data.map(row =>
        csvHeaders.map(header => {
          const value = row[header];
          // Handle values that might contain commas or quotes
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value || '';
        }).join(',')
      )
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
  };

  return (
    <CustomButton
      variant="outline"
      size="sm"
      onClick={downloadCSV}
      disabled={data.length === 0}
    >
      <Download className="h-4 w-4 mr-2" />
      Download CSV
    </CustomButton>
  );
};

export default DownloadButton;
