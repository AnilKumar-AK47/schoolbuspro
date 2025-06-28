
import React, { useState, useCallback } from 'react';
import { Upload, Download, AlertCircle, CheckCircle, X } from 'lucide-react';
import CustomButton from '../UI/CustomButton';

interface CSVUploadProps {
  onUpload: (data: unknown[]) => Promise<void>;
  templateHeaders: string[];
  entityType: 'students' | 'routes' | 'buses' | 'branches' | 'slabs';
  onClose: () => void;
}

const CSVUpload: React.FC<CSVUploadProps> = ({ 
  onUpload, 
  templateHeaders, 
  entityType, 
  onClose 
}) => {
  const [csvData, setCsvData] = useState<unknown[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const downloadTemplate = () => {
    const csvContent = templateHeaders.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entityType}_template.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const parseCSV = (text: string): unknown[] => {
    const lines = text.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    
    return lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
      const obj: unknown = {};
      headers.forEach((header, index) => {
        obj[header] = values[index] || '';
      });
      return obj;
    });
  };

  const validateData = (data: unknown[]): string[] => {
    const errors: string[] = [];
    
    data.forEach((row, index) => {
      templateHeaders.forEach(header => {
        if (!row[header] && ['name', 'routeId', 'busId', 'branchId'].includes(header)) {
          errors.push(`Row ${index + 1}: ${header} is required`);
        }
      });
    });

    return errors;
  };

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = parseCSV(text);
        const errors = validateData(parsed);
        
        if (errors.length > 0) {
          setValidationErrors(errors);
          setUploadStatus('error');
        } else {
          setCsvData(parsed);
          setValidationErrors([]);
          setUploadStatus('idle');
        }
      } catch (error) {
        setValidationErrors(['Failed to parse CSV file. Please check the format.']);
        setUploadStatus('error');
      }
    };
    reader.readAsText(file);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateHeaders]);

  const handleUpload = async () => {
    if (csvData.length === 0) return;

    setIsUploading(true);
    try {
      await onUpload(csvData);
      setUploadStatus('success');
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (error) {
      setUploadStatus('error');
      setValidationErrors(['Failed to upload data. Please try again.']);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Template Download */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-blue-900">Download Template</h3>
            <p className="text-sm text-blue-700 mt-1">
              Download the CSV template to ensure proper formatting
            </p>
          </div>
          <CustomButton
            variant="outline"
            size="sm"
            onClick={downloadTemplate}
          >
            <Download className="h-4 w-4 mr-2" />
            Template
          </CustomButton>
        </div>
      </div>

      {/* File Upload */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Upload CSV File
        </label>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
          <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
          <div className="text-sm text-gray-600 mb-2">
            Drag and drop your CSV file here, or click to browse
          </div>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="hidden"
            id="csv-upload"
          />
          <label
            htmlFor="csv-upload"
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 cursor-pointer"
          >
            Choose File
          </label>
        </div>
      </div>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 mr-2 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-medium text-red-900">Validation Errors</h3>
              <ul className="text-sm text-red-700 mt-1 space-y-1">
                {validationErrors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Success Message */}
      {uploadStatus === 'success' && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
            <span className="text-sm font-medium text-green-900">
              Upload successful! {csvData.length} {entityType} added.
            </span>
          </div>
        </div>
      )}

      {/* Data Preview */}
      {csvData.length > 0 && validationErrors.length === 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-2">
            Preview ({csvData.length} rows)
          </h3>
          <div className="max-h-48 overflow-auto border border-gray-200 rounded-lg">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {templateHeaders.map((header) => (
                    <th
                      key={header}
                      className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {csvData.slice(0, 5).map((row, index) => (
                  <tr key={index}>
                    {templateHeaders.map((header) => (
                      <td
                        key={header}
                        className="px-3 py-2 whitespace-nowrap text-sm text-gray-900"
                      >
                        {row[header]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {csvData.length > 5 && (
            <p className="text-xs text-gray-500 mt-1">
              Showing first 5 rows of {csvData.length} total rows
            </p>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
        <CustomButton
          variant="outline"
          onClick={onClose}
        >
          <X className="h-4 w-4 mr-2" />
          Cancel
        </CustomButton>
        <CustomButton
          onClick={handleUpload}
          disabled={csvData.length === 0 || validationErrors.length > 0}
          loading={isUploading}
        >
          <Upload className="h-4 w-4 mr-2" />
          Upload {csvData.length} {entityType}
        </CustomButton>
      </div>
    </div>
  );
};

export default CSVUpload;
