import React, { useEffect, useState } from 'react';
import { FeeSlab } from '../../types';
import { useDatabase } from '../../hooks/useDatabase';
import { useToast } from '../../hooks/use-toast';
import CustomButton from '@/components/ui/CustomButton';
import { useAuthContext } from '../Auth/AuthContext';

interface FeeSlabFormProps {
  slab: FeeSlab | null;
  onClose: () => void;
  onCancel?: () => void;
}

const FeeSlabForm: React.FC<FeeSlabFormProps> = ({ slab, onClose, onCancel }) => {
  const { createFeeSlab, updateFeeSlab } = useDatabase();
  const { toast } = useToast();
  const { profile } = useAuthContext();

  const [formData, setFormData] = useState({
    min_distance: slab?.minDistance || 0,
    max_distance: slab?.maxDistance || 0,
    annual_fee: slab?.annualFee || 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (slab) {
      setFormData({
        min_distance: slab.minDistance,
        max_distance: slab.maxDistance,
        annual_fee: slab.annualFee,
      });
    }
  }, [slab]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profile?.role === 'admin') {
      toast({
        title: 'Permission Denied',
        description: 'Admins are not allowed to add or update fee slabs.',
        variant: 'destructive',
      });
      return;
    }
    setLoading(true);
    try {
      const slabData = {
        minDistance: formData.min_distance,
        maxDistance: formData.max_distance,
        annualFee: formData.annual_fee,
        organizationId: profile?.organizationId || '',
      };

      if (slab) {
        await updateFeeSlab({ id: slab.id, data: slabData });
        toast({
          title: "Success",
          description: "Fee slab updated successfully",
        });
      } else {
        await createFeeSlab(slabData);
        toast({
          title: "Success",
          description: "Slab created successfully",
        });
      }

      onClose();
    } catch (error) {
      console.error('Error saving Slab:', error);
      toast({
        title: "Error",
        description: "Failed to save Slab",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      onClose();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="min_distance" className="block text-sm font-medium text-claude-700 mb-1">Min Distance (KM)</label>

          <input
            name="min_distance"
            id="min_distance"
            type="number"
            value={formData.min_distance}
            onChange={handleChange}
            min={0}
            required
            className="input-field"
            placeholder="Enter minimum distance"

          />
        </div>

        <div>
          <label htmlFor="max_distance" className="block text-sm font-medium text-claude-700 mb-1">Max Distance (KM)</label>

          <input
            name="max_distance"
            id="max_distance"
            type="number"
            value={formData.max_distance}
            onChange={handleChange}
            min={0}
            required
            className="input-field"
            placeholder="Enter maximum distance"

          />
        </div>

        <div>
        <label htmlFor="max_distance" className="block text-sm font-medium text-claude-700 mb-1">Annual Fee (₹)</label>
          <input
            name="annual_fee"
            id="annual_fee"
            type="number"
            value={formData.annual_fee}
            onChange={handleChange}
            min={1}
            required
            className="input-field"
            placeholder="Enter annual fee"
          />
        </div>

      </div>

      <div className="flex justify-end space-x-3 pt-4 border-t border-claude-200">
        <CustomButton
          type="button"
          variant="outline"
          onClick={handleCancel}
        >
          Cancel
        </CustomButton>
        <CustomButton
          type="submit"
          loading={loading}
        >
          {slab ? 'Update Fee Slab' : 'Add Fee Slab'}
        </CustomButton>
      </div>
    </form>
  );
};

export default FeeSlabForm;