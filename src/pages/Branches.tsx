import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Search, Building, Phone, Mail, Upload } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { Branch } from '../types';
import CustomButton from '../components/ui/CustomButton';
import DataTable from '../components/ui/DataTable';
import BranchForm from '../components/Forms/BranchForm';
import CSVUpload from '../components/Forms/CSVUpload';
import { useToast } from '../hooks/use-toast';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';
import { branchesService } from '../services/database';
import Modal from '@/components/ui/Modal';
import { useApp } from '../context/AppContext';

type CSVBranchData = {
  name: string;
  branchId: string;
  address: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  city: string;
  state: string;
  pincode: string;
  status: 'active' | 'inactive';
};

const Branches: React.FC = () => {
  const { branches, deleteBranch } = useDatabase();
  const { toast } = useToast();
  const { user } = useApp().state;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredBranches = useMemo(() => {
    return branches.filter(branch => {
      const matchesSearch = branch.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           branch.branchId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           branch.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           branch.contactPerson.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || branch.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [branches, searchTerm, statusFilter]);

  const handleAddBranch = () => {
    setEditingBranch(null);
    setIsModalOpen(true);
  };

  const handleEditBranch = (branch: Branch) => {
    setEditingBranch(branch);
    setIsModalOpen(true);
  };

  const handleDeleteBranch = async (branchId: string) => {
    if (window.confirm('Are you sure you want to delete this branch?')) {
      try {
        await deleteBranch(branchId);
        toast({
          title: "Success",
          description: "Branch deleted successfully",
        });
      } catch (error) {
        console.error('Error deleting branch:', error);
        toast({
          title: "Error",
          description: "Failed to delete branch",
          variant: "destructive",
        });
      }
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingBranch(null);
  };

  const handleBulkUpload = async (csvData: CSVBranchData[]) => {
    try {
      // Process each branch from CSV
      for (const row of csvData) {
        const branchData: Omit<Branch, 'id' | 'createdAt' | 'updatedAt'> = {
          name: row.name,
          branchId: row.branchId,
          address: row.address,
          contactPerson: row.contactPerson,
          contactPhone: row.contactPhone,
          contactEmail: row.contactEmail,
          city: row.city,
          state: row.state,
          pincode: row.pincode,
          organizationId: user?.organizationId || '',
          status: (row.status as 'active' | 'inactive') || 'active',
        };

        // Create branch in database
        await branchesService.create(branchData);
      }

      toast({
        title: "Success",
        description: `Successfully uploaded ${csvData.length} branches`,
      });
    } catch (error) {
      console.error('Error processing bulk upload:', error);
      toast({
        title: "Error",
        description: "Failed to upload branches. Please check the CSV format and try again.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const csvTemplateHeaders = [
    'name',
    'branchId',
    'address',
    'contactPerson',
    'contactPhone',
    'contactEmail',
    'city',
    'state',
    'pincode',
    'status'
  ];

  const columns = [
    {
      key: 'branchId',
      header: 'Branch ID',
      sortable: true,
      render: (value: string) => (
        <span className="font-mono text-sm">{value}</span>
      )
    },
    {
      key: 'name',
      header: 'Branch Name',
      className: 'w-[120px]',
      sortable: true,
      render: (value: string) => (
        <div className="flex items-center space-x-2">
          <Building className="h-4 w-4 text-blue-500" />
          <span className="font-medium whitespace-nowrap">{value}</span>
        </div>
      )
    },
    {
      key: 'city',
      header: 'City',
      sortable: true,
      render: (value: string) => (
        <span className="text-gray-600">{value}</span>
      )
    },
    {
      key: 'contactPerson',
      header: 'Contact Person',
      render: (value: string) => (
        <span className="text-gray-700">{value}</span>
      )
    },
    {
      key: 'contactPhone',
      header: 'Phone',
      render: (value: string) => (
        <div className="flex items-center space-x-2">
          <Phone className="h-4 w-4 text-gray-400" />
          <span className="text-gray-600">{value}</span>
        </div>
      )
    },
    {
      key: 'contactEmail',
      header: 'Email',
      render: (value: string) => (
        <div className="flex items-center space-x-2">
          <Mail className="h-4 w-4 text-gray-400" />
          <span className="text-gray-600">{value}</span>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {value}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_: unknown, branch: Branch) => (
        <div className="flex space-x-2">
          {user?.role !== 'admin' && (
            <>
              <CustomButton
                variant="ghost"
                size="sm"
                onClick={() => handleEditBranch(branch)}
              >
                <Edit className="h-4 w-4" />
              </CustomButton>
              <CustomButton
                variant="ghost"
                size="sm"
                onClick={() => handleDeleteBranch(branch.id)}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </CustomButton>
            </>
          )}
        </div>
      )
    },
  ];

  return (
    <div className="h-full flex flex-col space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Branches</h1>
          <p className="text-gray-600 mt-1">Manage school branches and campus locations</p>
        </div>
        <div className="flex space-x-3">
          <CustomButton variant="outline" onClick={() => setIsBulkUploadOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Bulk Upload
          </CustomButton>
          {user?.role !== 'admin' && (
            <CustomButton onClick={handleAddBranch}>
              <Plus className="h-4 w-4 mr-2" />
              Add Branch
            </CustomButton>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search branches..."
              className="pl-10 input-field"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <RadixSelect.Root
            value={statusFilter}
            onValueChange={value => setStatusFilter(value)}
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              aria-label="Status Filter"
            >
              <RadixSelect.Value placeholder="All Status" />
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
                    value="all"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>All Status</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="active"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Active</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="inactive"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Inactive</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>

          <div className="flex items-center text-sm text-gray-600">
            <span className="font-medium mr-2">Total Branches:</span>
            <span>{filteredBranches.length}</span>
          </div>
        </div>
      </div>

      {/* Branches Table */}
      <DataTable
        data={filteredBranches}
        columns={columns}
        emptyMessage="No branches found"
        downloadFilename="branches"
        showDownload={true}
        pageSize={25}
      />

      {/* Add/Edit Branch Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingBranch ? 'Edit Branch' : 'Add New Branch'}
        size="lg"
      >
        <BranchForm
          branch={editingBranch}
          onClose={handleCloseModal}
        />
      </Modal>

      {/* Bulk Upload Modal */}
      <Modal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        title="Bulk Upload Branches"
        size="lg"
      >
        <CSVUpload
          onUpload={handleBulkUpload}
          templateHeaders={csvTemplateHeaders}
          entityType="branches"
          onClose={() => setIsBulkUploadOpen(false)}
        />
      </Modal>
    </div>
  );
};

export default Branches;
