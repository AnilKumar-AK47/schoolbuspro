import React, { useState, useEffect } from 'react';
import { Organization } from '../../types';
import CustomButton from '../ui/CustomButton';
import { useToast } from '../../hooks/use-toast';
import { organizationsService } from '@/services/organizationDatabase';

interface OrganizationFormProps {
  organization?: Organization | null;
  onClose: () => void;
}

const OrganizationForm: React.FC<OrganizationFormProps> = ({ organization, onClose }) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    address: '',
    contactPerson: '',
    contactEmail: '',
    contactPhone: '',
    city: '',
    state: '',
    pincode: '',
    logoUrl: '',
    website: '',
    status: 'active' as 'active' | 'inactive' | 'suspended',
    subscriptionPlan: 'basic' as 'basic' | 'premium' | 'enterprise',
    maxBranches: 5,
    maxStudents: 1000,
  });

  useEffect(() => {
    if (organization) {
      setFormData({
        name: organization.name || '',
        slug: organization.slug || '',
        description: organization.description || '',
        address: organization.address || '',
        contactPerson: organization.contactPerson || '',
        contactEmail: organization.contactEmail || '',
        contactPhone: organization.contactPhone || '',
        city: organization.city || '',
        state: organization.state || '',
        pincode: organization.pincode || '',
        logoUrl: organization.logoUrl || '',
        website: organization.website || '',
        status: organization.status || 'active',
        subscriptionPlan: organization.subscriptionPlan || 'basic',
        maxBranches: organization.maxBranches || 5,
        maxStudents: organization.maxStudents || 1000,
      });
    }
  }, [organization]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) || 0 : value
    }));

    // Auto-generate slug from name
    if (name === 'name' && !organization) {
      const slug = value.toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      setFormData(prev => ({ ...prev, slug }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (organization) {
        await organizationsService.update(organization.id, formData);
        toast({
          title: 'Success',
          description: 'Organization updated successfully',
        });
      } else {
        await organizationsService.create(formData);
        toast({
          title: 'Success',
          description: 'Organization created successfully',
        });
      }
      onClose();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save organization',
        variant: 'destructive',
      });
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-claude-700 mb-1">
            Organization Name *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            className="input-field"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter organization name"
          />
        </div>

        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-claude-700 mb-1">
            URL Slug *
          </label>
          <input
            type="text"
            id="slug"
            name="slug"
            required
            className="input-field"
            value={formData.slug}
            onChange={handleChange}
            placeholder="organization-slug"
            pattern="[a-z0-9-]+"
            title="Only lowercase letters, numbers, and hyphens allowed"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="description" className="block text-sm font-medium text-claude-700 mb-1">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            className="input-field"
            value={formData.description}
            onChange={handleChange}
            placeholder="Brief description of the organization"
          />
        </div>

        <div>
          <label htmlFor="contactPerson" className="block text-sm font-medium text-claude-700 mb-1">
            Contact Person
          </label>
          <input
            type="text"
            id="contactPerson"
            name="contactPerson"
            className="input-field"
            value={formData.contactPerson}
            onChange={handleChange}
            placeholder="Primary contact person"
          />
        </div>

        <div>
          <label htmlFor="contactEmail" className="block text-sm font-medium text-claude-700 mb-1">
            Contact Email
          </label>
          <input
            type="email"
            id="contactEmail"
            name="contactEmail"
            className="input-field"
            value={formData.contactEmail}
            onChange={handleChange}
            placeholder="contact@organization.com"
          />
        </div>

        <div>
          <label htmlFor="contactPhone" className="block text-sm font-medium text-claude-700 mb-1">
            Contact Phone
          </label>
          <input
            type="tel"
            id="contactPhone"
            name="contactPhone"
            className="input-field"
            value={formData.contactPhone}
            onChange={handleChange}
            placeholder="+1-555-123-4567"
          />
        </div>

        <div>
          <label htmlFor="website" className="block text-sm font-medium text-claude-700 mb-1">
            Website
          </label>
          <input
            type="url"
            id="website"
            name="website"
            className="input-field"
            value={formData.website}
            onChange={handleChange}
            placeholder="https://organization.com"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="address" className="block text-sm font-medium text-claude-700 mb-1">
            Address
          </label>
          <textarea
            id="address"
            name="address"
            rows={2}
            className="input-field"
            value={formData.address}
            onChange={handleChange}
            placeholder="Full address"
          />
        </div>

        <div>
          <label htmlFor="city" className="block text-sm font-medium text-claude-700 mb-1">
            City
          </label>
          <input
            type="text"
            id="city"
            name="city"
            className="input-field"
            value={formData.city}
            onChange={handleChange}
            placeholder="City"
          />
        </div>

        <div>
          <label htmlFor="state" className="block text-sm font-medium text-claude-700 mb-1">
            State
          </label>
          <input
            type="text"
            id="state"
            name="state"
            className="input-field"
            value={formData.state}
            onChange={handleChange}
            placeholder="State"
          />
        </div>

        <div>
          <label htmlFor="pincode" className="block text-sm font-medium text-claude-700 mb-1">
            Pincode
          </label>
          <input
            type="text"
            id="pincode"
            name="pincode"
            className="input-field"
            value={formData.pincode}
            onChange={handleChange}
            placeholder="123456"
          />
        </div>

        <div>
          <label htmlFor="status" className="block text-sm font-medium text-claude-700 mb-1">
            Status *
          </label>
          <select
            id="status"
            name="status"
            required
            className="input-field"
            value={formData.status}
            onChange={handleChange}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <div>
          <label htmlFor="subscriptionPlan" className="block text-sm font-medium text-claude-700 mb-1">
            Subscription Plan *
          </label>
          <select
            id="subscriptionPlan"
            name="subscriptionPlan"
            required
            className="input-field"
            value={formData.subscriptionPlan}
            onChange={handleChange}
          >
            <option value="basic">Basic</option>
            <option value="premium">Premium</option>
            <option value="enterprise">Enterprise</option>
          </select>
        </div>

        <div>
          <label htmlFor="maxBranches" className="block text-sm font-medium text-claude-700 mb-1">
            Max Branches *
          </label>
          <input
            type="number"
            id="maxBranches"
            name="maxBranches"
            required
            min="1"
            className="input-field"
            value={formData.maxBranches}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="maxStudents" className="block text-sm font-medium text-claude-700 mb-1">
            Max Students *
          </label>
          <input
            type="number"
            id="maxStudents"
            name="maxStudents"
            required
            min="1"
            className="input-field"
            value={formData.maxStudents}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="flex justify-end space-x-3 pt-4 border-t">
        <CustomButton
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={loading}
        >
          Cancel
        </CustomButton>
        <CustomButton
          type="submit"
          loading={loading}
        >
          {organization ? 'Update Organization' : 'Create Organization'}
        </CustomButton>
      </div>
    </form>
  );
};

export default OrganizationForm;
