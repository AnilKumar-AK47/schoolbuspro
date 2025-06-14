
import React, { useState } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import CustomButton from '../UI/CustomButton';

interface CSVUploadProps {
  onUpload: (data: any[]) => Promise<void>;
  templateHeaders: string[];
  entityType: 'students' | 'routes' | 'buses';
  onClose: () => void;
}

const CSVUpload: React.FC<CSVUploadProps> = ({ onUpload, templateHeaders, entityType, onClose }) => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [preview, setPreview] = useState<any[]>([]);

  const parseCSV = (text: string): any[] => {
    const lines = text.split('\n').filter(line => line.trim());
    const headers = lines[0].split(',').map(h => h.trim());
    
    return lines.slice(1).map((line, index) => {
      const values = line.split(',').map(v => v.trim());
      const obj: any = {};
      headers.forEach((header, i) => {
        obj[header] = values[i] || '';
      });
      obj._lineNumber = index + 2; // +2 because we start from line 2 (after header)
      return obj;
    });
  };

  const validateData = (data: any[]): string[] => {
    const errors: string[] = [];
    
    if (data.length === 0) {
      errors.push('CSV file is empty or has no data rows');
      return errors;
    }

    // Check required headers
    const firstRow = data[0];
    const missingHeaders = templateHeaders.filter(header => !(header in firstRow));
    if (missingHeaders.length > 0) {
      errors.push(`Missing required columns: ${missingHeaders.join(', ')}`);
    }

    // Validate each row based on entity type
    data.forEach((row, index) => {
      const lineNumber = row._lineNumber || index + 2;
      
      if (entityType === 'students') {
        if (!row.fullName?.trim()) errors.push(`Line ${lineNumber}: Full Name is required`);
        if (!row.studentId?.trim()) errors.push(`Line ${lineNumber}: Student ID is required`);
        if (!row.email?.trim()) errors.push(`Line ${lineNumber}: Email is required`);
        if (!row.phone?.trim()) errors.push(`Line ${lineNumber}: Phone is required`);
      } else if (entityType === 'routes') {
        if (!row.name?.trim()) errors.push(`Line ${lineNumber}: Route Name is required`);
        if (!row.routeId?.trim()) errors.push(`Line ${lineNumber}: Route ID is required`);
        if (!row.startPoint?.trim()) errors.push(`Line ${lineNumber}: Start Point is required`);
        if (!row.endPoint?.trim()) errors.push(`Line ${lineNumber}: End Point is required`);
        if (!row.monthlyFee || isNaN(parseFloat(row.monthlyFee))) {
          errors.push(`Line ${lineNumber}: Valid Monthly Fee is required`);
        }
      } else if (entityType === 'buses') {
        if (!row.busId?.trim()) errors.push(`Line ${lineNumber}: Bus ID is required`);
        if (!row.driverName?.trim()) errors.push(`Line ${lineNumber}: Driver Name is required`);
        if (!row.driverPhone?.trim()) errors.push(`Line ${lineNumber}: Driver Phone is required`);
        if (!row.capacity || isNaN(parseInt(row.capacity))) {
          errors.push(`Line ${lineNumber}: Valid Capacity is required`);
        }
      }
    });

    return errors;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setErrors([]);
      
      // Read and preview file
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        try {
          const parsedData = parseCSV(text);
          setPreview(parsedData.slice(0, 5)); // Show first 5 rows as preview
          
          const validationErrors = validateData(parsedData);
          setErrors(validationErrors);
        } catch (error) {
          setErrors(['Error parsing CSV file. Please check the format.']);
        }
      };
      reader.readAsText(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const text = event.target?.result as string;
        const parsedData = parseCSV(text);
        
        const validationErrors = validateData(parsedData);
        if (validationErrors.length > 0) {
          setErrors(validationErrors);
          setLoading(false);
          return;
        }
        
        await onUpload(parsedData);
        onClose();
      };
      reader.readAsText(file);
    } catch (error) {
      setErrors(['Error uploading file. Please try again.']);
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const csvContent = templateHeaders.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entityType}_template.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Template Download */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-blue-900">Download CSV Template</h3>
            <p className="text-xs text-blue-700 mt-1">
              Download the template to ensure your CSV has the correct format
            </p>
          </div>
          <CustomButton variant="outline" size="sm" onClick={downloadTemplate}>
            <FileText className="h-4 w-4 mr-2" />
            Download Template
          </CustomButton>
        </div>
      </div>

      {/* File Upload */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Upload CSV File
        </label>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
          <div className="text-center">
            <Upload className="mx-auto h-12 w-12 text-gray-400" />
            <div className="mt-4">
              <label htmlFor="csv-upload" className="cursor-pointer">
                <span className="text-sm font-medium text-blue-600 hover:text-blue-500">
                  Upload a CSV file
                </span>
                <input
                  id="csv-upload"
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              <p className="text-xs text-gray-500 mt-1">CSV files only</p>
            </div>
          </div>
        </div>
      </div>

      {/* Errors */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 mr-2" />
            <div>
              <h3 className="text-sm font-medium text-red-900">Validation Errors</h3>
              <ul className="text-xs text-red-700 mt-2 space-y-1">
                {errors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Preview */}
      {preview.length > 0 && errors.length === 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-green-900 mb-2">Preview (First 5 rows)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="border-b border-green-200">
                  {templateHeaders.map(header => (
                    <th key={header} className="text-left py-1 px-2 font-medium text-green-800">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.map((row, index) => (
                  <tr key={index} className="border-b border-green-100">
                    {templateHeaders.map(header => (
                      <td key={header} className="py-1 px-2 text-green-700">
                        {row[header] || '-'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-green-600 mt-2">
            {preview.length < 5 ? `${preview.length} rows total` : `Showing 5 of many rows`}
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
        <CustomButton variant="outline" onClick={onClose}>
          Cancel
        </CustomButton>
        <CustomButton
          onClick={handleUpload}
          disabled={!file || errors.length > 0}
          loading={loading}
        >
          <Upload className="h-4 w-4 mr-2" />
          Upload {entityType}
        </CustomButton>
      </div>
    </div>
  );
};

export default CSVUpload;
