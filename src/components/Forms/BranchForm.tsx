import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../hooks/useDatabase';
import { Branch } from '../../types';
import CustomButton from '../ui/CustomButton';
import { useToast } from '../../hooks/use-toast';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';
import { useAuthContext } from '../Auth/AuthContext';

interface BranchFormProps {
  branch?: Branch | null;
  onClose: () => void;
}

const BranchForm: React.FC<BranchFormProps> = ({ branch, onClose }) => {
  const { createBranch, updateBranch } = useDatabase();
  const { toast } = useToast();
  const { profile } = useAuthContext();
  
  const [formData, setFormData] = useState({
    name: '',
    branchId: '',
    address: '',
    contactPerson: '',
    contactPhone: '',
    contactEmail: '',
    city: '',
    state: '',
    pincode: '',
    status: 'active' as 'active' | 'inactive',
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (branch) {
      setFormData({
        name: branch.name,
        branchId: branch.branchId,
        address: branch.address,
        contactPerson: branch.contactPerson,
        contactPhone: branch.contactPhone,
        contactEmail: branch.contactEmail,
        city: branch.city,
        state: branch.state,
        pincode: branch.pincode,
        status: branch.status,
      });
    }
  }, [branch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profile?.role === 'admin') {
      toast({
        title: 'Permission Denied',
        description: 'Admins are not allowed to add or update branches.',
        variant: 'destructive',
      });
      return;
    }
    setLoading(true);

    try {
      const branchData = {
        name: formData.name,
        branchId: formData.branchId,
        address: formData.address,
        contactPerson: formData.contactPerson,
        contactPhone: formData.contactPhone,
        contactEmail: formData.contactEmail,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        organizationId: profile?.organizationId || '',
        status: formData.status,
      };

      if (branch) {
        await updateBranch({ id: branch.id, data: branchData });
        toast({
          title: "Success",
          description: "Branch updated successfully",
        });
      } else {
        await createBranch(branchData);
        toast({
          title: "Success",
          description: "Branch created successfully",
        });
      }

      onClose();
    } catch (error) {
      console.error('Error saving branch:', error);
      toast({
        title: "Error",
        description: "Failed to save branch",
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-claude-700 mb-1">
            Branch Name *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            className="input-field"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter branch name"
          />
        </div>

        <div>
          <label htmlFor="branchId" className="block text-sm font-medium text-claude-700 mb-1">
            Branch ID *
          </label>
          <input
            type="text"
            id="branchId"
            name="branchId"
            required
            className="input-field"
            value={formData.branchId}
            onChange={handleChange}
            placeholder="Enter unique branch ID"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="address" className="block text-sm font-medium text-claude-700 mb-1">
            Address *
          </label>
          <input
            type="text"
            id="address"
            name="address"
            required
            className="input-field"
            value={formData.address}
            onChange={handleChange}
            placeholder="Enter full address"
          />
        </div>

        <div>
          <label htmlFor="city" className="block text-sm font-medium text-claude-700 mb-1">
            City *
          </label>
          <input
            type="text"
            id="city"
            name="city"
            required
            className="input-field"
            value={formData.city}
            onChange={handleChange}
            placeholder="Enter city"
          />
        </div>

        <div>
          <label htmlFor="state" className="block text-sm font-medium text-claude-700 mb-1">
            State *
          </label>
          <input
            type="text"
            id="state"
            name="state"
            required
            className="input-field"
            value={formData.state}
            onChange={handleChange}
            placeholder="Enter state"
          />
        </div>

        <div>
          <label htmlFor="pincode" className="block text-sm font-medium text-claude-700 mb-1">
            Pincode *
          </label>
          <input
            type="text"
            id="pincode"
            name="pincode"
            required
            className="input-field"
            value={formData.pincode}
            onChange={handleChange}
            placeholder="Enter pincode"
          />
        </div>

        <div>
          <label htmlFor="contactPerson" className="block text-sm font-medium text-claude-700 mb-1">
            Contact Person *
          </label>
          <input
            type="text"
            id="contactPerson"
            name="contactPerson"
            required
            className="input-field"
            value={formData.contactPerson}
            onChange={handleChange}
            placeholder="Enter contact person name"
          />
        </div>

        <div>
          <label htmlFor="contactPhone" className="block text-sm font-medium text-claude-700 mb-1">
            Contact Phone *
          </label>
          <input
            type="tel"
            id="contactPhone"
            name="contactPhone"
            required
            className="input-field"
            value={formData.contactPhone}
            onChange={handleChange}
            placeholder="Enter contact phone"
          />
        </div>

        <div>
          <label htmlFor="contactEmail" className="block text-sm font-medium text-claude-700 mb-1">
            Contact Email *
          </label>
          <input
            type="email"
            id="contactEmail"
            name="contactEmail"
            required
            className="input-field"
            value={formData.contactEmail}
            onChange={handleChange}
            placeholder="Enter contact email"
          />
        </div>

        <div>
          <label htmlFor="status" className="block text-sm font-medium text-claude-700 mb-1">
            Status
          </label>
          <RadixSelect.Root
            value={formData.status}
            onValueChange={value =>
              setFormData(prev => ({
                ...prev,
                status: value as 'active' | 'inactive'
              }))
            }
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              id="status"
              aria-label="Status"
            >
              <RadixSelect.Value placeholder="Select status" />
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
        </div>
      </div>

      <div className="flex justify-end space-x-3 pt-4 border-t border-claude-200">
        <CustomButton
          type="button"
          variant="outline"
          onClick={onClose}
        >
          Cancel
        </CustomButton>
        <CustomButton
          type="submit"
          loading={loading}
        >
          {branch ? 'Update Branch' : 'Add Branch'}
        </CustomButton>
      </div>
    </form>
  );
};

export default BranchForm;
