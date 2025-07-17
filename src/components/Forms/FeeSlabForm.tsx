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
  const [selectedClasses, setSelectedClasses] = useState<string[]>(slab?.class || []);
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
      setSelectedClasses(slab.class || []);
    }
  }, [slab]);

  // Available class options
  const classOptions = [
    'play class', 'lkg', 'ukg',
    'class 1', 'class 2', 'class 3', 'class 4', 'class 5',
    'class 6', 'class 7', 'class 8', 'class 9', 'class 10',
    'junior inter', 'senior inter'
  ];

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
        class: selectedClasses.length > 0 ? selectedClasses : null,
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

  const handleClassToggle = (className: string) => {
    setSelectedClasses(prev => {
      if (prev.includes(className)) {
        return prev.filter(c => c !== className);
      } else {
        return [...prev, className];
      }
    });
  };

  const handleSelectAllClasses = () => {
    setSelectedClasses(classOptions);
  };

  const handleClearAllClasses = () => {
    setSelectedClasses([]);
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
        <label htmlFor="annual_fee" className="block text-sm font-medium text-claude-700 mb-1">Annual Fee (₹)</label>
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

      {/* Class Selection */}
      <div>
        <label className="block text-sm font-medium text-claude-700 mb-2">
          Applicable Classes
        </label>
        <p className="text-xs text-gray-500 mb-3">
          Select which classes this fee slab applies to. Leave empty to apply to all classes.
        </p>

        <div className="flex gap-2 mb-3">
          <button
            type="button"
            onClick={handleSelectAllClasses}
            className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={handleClearAllClasses}
            className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
          >
            Clear All
          </button>
        </div>

        <div className="grid grid-cols-3 md:grid-cols-4 gap-2 max-h-40 overflow-y-auto border border-gray-200 rounded p-3">
          {classOptions.map((className) => (
            <label key={className} className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedClasses.includes(className)}
                onChange={() => handleClassToggle(className)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700 capitalize">{className}</span>
            </label>
          ))}
        </div>

        {selectedClasses.length > 0 && (
          <p className="text-xs text-green-600 mt-2">
            Selected: {selectedClasses.join(', ')}
          </p>
        )}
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