// FeeSlabs.tsx

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Edit, Trash2, Search, Upload } from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import CustomButton from '../components/ui/CustomButton';
import Modal from '../components/ui/Modal';
import DataTable from '../components/ui/DataTable';
import CSVUpload from '../components/Forms/CSVUpload';
import { FeeSlab } from '../types';
import { feeSlabsService } from '../services/database';
import FeeSlabForm from '@/components/Forms/FeeSlabForm';
// import FeeSlabForm from '../components/Forms/FeeSlabForm';

const FeeSlabs: React.FC = () => {
  const { toast } = useToast();
  const [slabs, setSlabs] = useState<FeeSlab[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingSlab, setEditingSlab] = useState<FeeSlab | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchSlabs();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSlabs = async () => {
    setLoading(true);
    try {
      const data = await feeSlabsService.getAll();
      setSlabs(data);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to fetch slabs', variant: 'destructive' });
    }
    setLoading(false);
  };

  const handleAddSlab = () => {
    setEditingSlab(null);
    setIsModalOpen(true);
  };

  const handleEditSlab = (slab: FeeSlab) => {
    setEditingSlab(slab);
    setIsModalOpen(true);
  };

  const handleDeleteSlab = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this fee slab?')) {
      try {
        await feeSlabsService.delete(id);
        toast({ title: 'Success', description: 'Fee slab deleted successfully' });
        fetchSlabs();
      } catch (error) {
        toast({ title: 'Error', description: 'Failed to delete slab', variant: 'destructive' });
      }
    }
  };

  const filteredSlabs = useMemo(() => {
    return slabs.filter((slab) => {
      const min = slab.minDistance?.toString() || '';
      const max = slab.maxDistance?.toString() || '';
      const fee = slab.annualFee?.toString() || '';
      return (
        min.includes(searchTerm) ||
        max.includes(searchTerm) ||
        fee.includes(searchTerm)
      );
    });
  }, [slabs, searchTerm]);

  const columns = [
    {
      key: 'minDistance',
      header: 'Min Distance',
      sortable: true
    },
    {
      key: 'maxDistance',
      header: 'Max Distance',
      sortable: true
    },
    {
      key: 'annualFee',
      header: 'Annual Fee',
      sortable: true,
      render: (_: unknown, slab: FeeSlab) => (
        <span>₹{slab.annualFee?.toLocaleString() || 0}</span>
      )
    },
    {
      key: 'class',
      header: 'Applicable Classes',
      render: (_: unknown, slab: FeeSlab) => (
        <div className="max-w-xs">
          {!slab.class || slab.class.length === 0 ? (
            <span className="text-gray-500 text-sm">All Classes</span>
          ) : (
            <div className="flex flex-wrap gap-1">
              {slab.class.slice(0, 3).map((className, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                >
                  {className}
                </span>
              ))}
              {slab.class.length > 3 && (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                  +{slab.class.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_: unknown, slab: FeeSlab) => (
        <div className="flex space-x-2">
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleEditSlab(slab)}
          >
            <Edit className="h-4 w-4" />
          </CustomButton>
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleDeleteSlab(slab.id)}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </CustomButton>
        </div>
      )
    }
  ];

  const csvTemplateHeaders = ['minDistance', 'maxDistance', 'annualFee'];

  const handleBulkUpload = async (csvData: FeeSlab[]) => {
    try {
      await Promise.all(csvData.map((row) => feeSlabsService.create(row)));
      toast({ title: 'Success', description: 'Fee slabs uploaded' });
      fetchSlabs();
    } catch (error) {
      toast({ title: 'Error', description: 'Bulk upload failed', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fee Slabs</h1>
          <p className="text-gray-600 mt-1">Manage distance-wise annual fee slabs</p>
        </div>
        <div className="flex space-x-3">
          <CustomButton variant="outline" onClick={() => setIsBulkUploadOpen(true)}>
            <Upload className="h-4 w-4 mr-2" /> Bulk Upload
          </CustomButton>
          <CustomButton onClick={handleAddSlab}>
            <Plus className="h-4 w-4 mr-2" /> Add Fee Slab
          </CustomButton>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search fee slabs..."
              className="pl-10 input-field"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex items-center text-sm text-gray-600">
            <span className="font-medium mr-2">Total Slabs:</span>
            <span>{filteredSlabs.length}</span>
          </div>
        </div>
      </div>

      <DataTable
        data={filteredSlabs}
        columns={columns}
        loading={loading}
        emptyMessage="No fee slabs found"
        downloadFilename="fee-slabs"
        showDownload={true}
        pageSize={25}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSlab ? 'Edit Fee Slab' : 'Add New Fee Slab'}
        size="lg"
      >
        <FeeSlabForm
          slab={editingSlab}
          onClose={() => {
            setIsModalOpen(false);
            fetchSlabs();
          }}
          onCancel={() => setIsModalOpen(false)}
        />
      </Modal>

      <Modal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        title="Bulk Upload Fee Slabs"
        size="lg"
      >
        <CSVUpload
          onUpload={handleBulkUpload}
          templateHeaders={csvTemplateHeaders}
          entityType="slabs"
          onClose={() => setIsBulkUploadOpen(false)}
        />
      </Modal>
    </div>
  );
};

export default FeeSlabs;
