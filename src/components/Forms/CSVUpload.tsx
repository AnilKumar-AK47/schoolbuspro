import React, { useState, useCallback } from 'react';
import { Upload, Download, AlertCircle, CheckCircle, X } from 'lucide-react';
import CustomButton from '../ui/CustomButton';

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
    const sampleData = getSampleData(entityType);
    const csvContent = [
      templateHeaders.join(','),
      ...sampleData.map(row => 
        templateHeaders.map(header => {
          const value = row[header] || '';
          // Handle values that might contain commas or quotes
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      )
    ].join('\n');
    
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

  const getSampleData = (entityType: string): Record<string, string>[] => {
    switch (entityType) {
      case 'students':
        return [{
          fullName: 'John Doe',
          studentId: 'STU001',
          class: 'class 5',
          academicYear: '2024-25',
          email: 'john.doe@example.com',
          phone: '9876543210',
          address: '123 Main St, City',
          pickupLocation: 'Bus Stop 1',
          emergencyContactName: 'Jane Doe',
          emergencyContactPhone: '9876543211',
          emergencyContactRelationship: 'Mother',
          assignedRouteId: '',
          assignedBusId: '',
          branchId: '',
          feeSlabId: '',
          annualFee: '12000',
          status: 'active'
        }];
      case 'routes':
        return [{
          name: 'Route 1',
          routeId: 'R001',
          startPoint: 'School',
          endPoint: 'Downtown',
          distance: '10.5',
          status: 'active'
        }];
      case 'buses':
        return [{
          busId: 'BUS001',
          driverName: 'Driver Name',
          driverPhone: '9876543210',
          capacity: '30',
          assignedRoutes: 'R001,R002',
          branchId: '',
          maintenanceStatus: 'good',
          lastMaintenance: '2024-01-15',
          nextMaintenance: '2024-07-15',
          status: 'active'
        }];
      case 'branches':
        return [{
          name: 'Main Branch',
          branchId: 'BR001',
          address: '123 School St',
          contactPerson: 'Contact Person',
          contactPhone: '9876543210',
          contactEmail: 'contact@school.com',
          city: 'City',
          state: 'State',
          pincode: '123456',
          status: 'active'
        }];
      case 'slabs':
        return [{
          minDistance: '0',
          maxDistance: '5',
          annualFee: '12000'
        }];
      default:
        return [];
    }
  };

  const parseCSV = (text: string): unknown[] => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) {
      throw new Error('CSV file must have at least a header row and one data row');
    }
    
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    
    return lines.slice(1).map((line, index) => {
      // Handle quoted values properly
      const values: string[] = [];
      let current = '';
      let inQuotes = false;
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            // Escaped quote
            current += '"';
            i++; // Skip next quote
          } else {
            // Toggle quote state
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          // End of field
          values.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      
      // Add the last field
      values.push(current.trim());
      
      const obj: unknown = {};
      headers.forEach((header, headerIndex) => {
        obj[header] = values[headerIndex] || '';
      });
      
      return obj;
    });
  };

  const validateData = (data: unknown[]): string[] => {
    const errors: string[] = [];
    
    if (data.length === 0) {
      errors.push('No data rows found in CSV file');
      return errors;
    }
    
    data.forEach((row, index) => {
      const rowNum = index + 1;
      
      // Check for required fields based on entity type
      const requiredFields = getRequiredFields(entityType);
      
      requiredFields.forEach(field => {
        if (!row[field] || (typeof row[field] === 'string' && row[field].trim() === '')) {
          errors.push(`Row ${rowNum}: ${field} is required`);
        }
      });
      
      // Entity-specific validations
      switch (entityType) {
        case 'students':
          validateStudentRow(row, rowNum, errors);
          break;
        case 'routes':
          validateRouteRow(row, rowNum, errors);
          break;
        case 'buses':
          validateBusRow(row, rowNum, errors);
          break;
        case 'branches':
          validateBranchRow(row, rowNum, errors);
          break;
        case 'slabs':
          validateSlabRow(row, rowNum, errors);
          break;
      }
    });

    return errors;
  };

  const getRequiredFields = (entityType: string): string[] => {
    switch (entityType) {
      case 'students':
        return ['fullName', 'studentId', 'class', 'academicYear', 'phone'];
      case 'routes':
        return ['name', 'routeId', 'startPoint', 'endPoint'];
      case 'buses':
        return ['busId', 'driverName', 'driverPhone', 'capacity'];
      case 'branches':
        return ['name', 'branchId', 'address', 'contactPerson', 'contactPhone'];
      case 'slabs':
        return ['minDistance', 'maxDistance', 'annualFee'];
      default:
        return [];
    }
  };

  const validateStudentRow = (row: unknown, rowNum: number, errors: string[]) => {
    const student = row as Record<string, unknown>;
    
    // Validate class
    if (student.class && ![
      'play class', 'lkg', 'ukg',
      'class 1', 'class 2', 'class 3', 'class 4', 'class 5',
      'class 6', 'class 7', 'class 8', 'class 9', 'class 10',
      'junior inter', 'senior inter'
    ].includes(student.class as string)) {
      errors.push(`Row ${rowNum}: class must be one of play class, lkg, ukg, class 1-10, junior inter, or senior inter`);
    }
    
    // Validate email format
    if (student.email && String(student.email).trim() !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(student.email))) {
      errors.push(`Row ${rowNum}: invalid email format`);
    }
    
    // // Validate distance
    // if (student.distanceFromEndpoint && String(student.distanceFromEndpoint) !== '' && isNaN(parseFloat(String(student.distanceFromEndpoint)))) {
    //   errors.push(`Row ${rowNum}: distanceFromEndpoint must be a number`);
    // }
    
    // Validate annual fee
    if (student.annualFee && isNaN(parseFloat(student.annualFee as string))) {
      errors.push(`Row ${rowNum}: annualFee must be a number`);
    }
    
    // Validate status
    if (student.status && !['active', 'inactive'].includes(student.status as string)) {
      errors.push(`Row ${rowNum}: status must be 'active' or 'inactive'`);
    }
  };

  const validateRouteRow = (row: unknown, rowNum: number, errors: string[]) => {
    const route = row as Record<string, unknown>;
    
    // Validate distance
    if (route.distance && isNaN(parseFloat(route.distance as string))) {
      errors.push(`Row ${rowNum}: distance must be a number`);
    }
    
    // Validate status
    if (route.status && !['active', 'inactive'].includes(route.status as string)) {
      errors.push(`Row ${rowNum}: status must be 'active' or 'inactive'`);
    }
  };

  const validateBusRow = (row: unknown, rowNum: number, errors: string[]) => {
    const bus = row as Record<string, unknown>;
    
    // Validate capacity
    if (bus.capacity && (isNaN(parseInt(bus.capacity as string)) || parseInt(bus.capacity as string) <= 0)) {
      errors.push(`Row ${rowNum}: capacity must be a positive number`);
    }
    
    // Validate maintenance status
    if (bus.maintenanceStatus && !['good', 'needs_service', 'in_service'].includes(bus.maintenanceStatus as string)) {
      errors.push(`Row ${rowNum}: maintenanceStatus must be 'good', 'needs_service', or 'in_service'`);
    }
    
    // Validate status
    if (bus.status && !['active', 'inactive'].includes(bus.status as string)) {
      errors.push(`Row ${rowNum}: status must be 'active' or 'inactive'`);
    }
  };

  const validateBranchRow = (row: unknown, rowNum: number, errors: string[]) => {
    const branch = row as Record<string, unknown>;
    
    // Validate email format
    if (branch.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(branch.contactEmail as string)) {
      errors.push(`Row ${rowNum}: invalid contact email format`);
    }
    
    // Validate status
    if (branch.status && !['active', 'inactive'].includes(branch.status as string)) {
      errors.push(`Row ${rowNum}: status must be 'active' or 'inactive'`);
    }
  };

  const validateSlabRow = (row: unknown, rowNum: number, errors: string[]) => {
    const slab = row as Record<string, unknown>;
    
    // Validate distances
    if (slab.minDistance && isNaN(parseFloat(slab.minDistance as string))) {
      errors.push(`Row ${rowNum}: minDistance must be a number`);
    }
    
    if (slab.maxDistance && isNaN(parseFloat(slab.maxDistance as string))) {
      errors.push(`Row ${rowNum}: maxDistance must be a number`);
    }
    
    if (slab.annualFee && isNaN(parseFloat(slab.annualFee as string))) {
      errors.push(`Row ${rowNum}: annualFee must be a number`);
    }
    
    // Validate distance range
    const minDist = parseFloat(slab.minDistance as string);
    const maxDist = parseFloat(slab.maxDistance as string);
    if (!isNaN(minDist) && !isNaN(maxDist) && minDist >= maxDist) {
      errors.push(`Row ${rowNum}: minDistance must be less than maxDistance`);
    }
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
