import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Plus, Edit, Trash2, Search, Building, Users, Upload, Settings } from 'lucide-react';
import { Organization } from '../types';
import CustomButton from '../components/ui/CustomButton';
import DataTable from '../components/ui/DataTable';
import { useToast } from '../hooks/use-toast';
import Modal from '@/components/ui/Modal';
import { useAuthContext } from '@/components/Auth/AuthContext';
import { organizationsService } from '@/services/organizationDatabase';
import OrganizationForm from '@/components/Forms/OrganizationForm';

const Organizations: React.FC = () => {
  const { toast } = useToast();
  const { profile } = useAuthContext();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrganization, setEditingOrganization] = useState<Organization | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchOrganizations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await organizationsService.getAll();
      setOrganizations(data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch organizations',
        variant: 'destructive',
      });
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    fetchOrganizations();
  }, [fetchOrganizations]);

  const filteredOrganizations = useMemo(() => {
    return organizations.filter(org =>
      org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.contactEmail?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [organizations, searchTerm]);

  // Only super admins can access this page
  if (profile?.role !== 'super_admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only super administrators can manage organizations.</p>
        </div>
      </div>
    );
  }

  const handleAddOrganization = () => {
    setEditingOrganization(null);
    setIsModalOpen(true);
  };

  const handleEditOrganization = (organization: Organization) => {
    setEditingOrganization(organization);
    setIsModalOpen(true);
  };

  const handleDeleteOrganization = async (id: string) => {
    if (!confirm('Are you sure you want to delete this organization? This action cannot be undone.')) {
      return;
    }

    try {
      await organizationsService.delete(id);
      toast({
        title: 'Success',
        description: 'Organization deleted successfully',
      });
      fetchOrganizations();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to delete organization',
        variant: 'destructive',
      });
    }
  };

  const handleSwitchOrganization = async (organizationId: string) => {
    try {
      await organizationsService.switchOrganization(organizationId);
      toast({
        title: 'Success',
        description: 'Organization switched successfully',
      });
      // Reload the page to refresh the context
      window.location.reload();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to switch organization',
        variant: 'destructive',
      });
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Organization Name',
      sortable: true,
      render: (_: unknown, org: Organization) => (
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <Building className="h-8 w-8 text-blue-600" />
          </div>
          <div>
            <div className="text-sm font-medium text-gray-900">{org.name}</div>
            <div className="text-sm text-gray-500">@{org.slug}</div>
          </div>
        </div>
      )
    },
    {
      key: 'contactInfo',
      header: 'Contact Info',
      render: (_: unknown, org: Organization) => (
        <div>
          <div className="text-sm text-gray-900">{org.contactPerson}</div>
          <div className="text-sm text-gray-500">{org.contactEmail}</div>
          <div className="text-sm text-gray-500">{org.contactPhone}</div>
        </div>
      )
    },
    {
      key: 'location',
      header: 'Location',
      render: (_: unknown, org: Organization) => (
        <div className="text-sm text-gray-900">
          {org.city && org.state ? `${org.city}, ${org.state}` : 'Not specified'}
        </div>
      )
    },
    {
      key: 'subscription',
      header: 'Plan',
      render: (_: unknown, org: Organization) => (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
          org.subscriptionPlan === 'enterprise' ? 'bg-purple-100 text-purple-800' :
          org.subscriptionPlan === 'premium' ? 'bg-blue-100 text-blue-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {org.subscriptionPlan}
        </span>
      )
    },
    {
      key: 'limits',
      header: 'Limits',
      render: (_: unknown, org: Organization) => (
        <div className="text-sm text-gray-900">
          <div>Branches: {org.maxBranches}</div>
          <div>Students: {org.maxStudents}</div>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (_: unknown, org: Organization) => (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
          org.status === 'active' ? 'bg-green-100 text-green-800' :
          org.status === 'suspended' ? 'bg-red-100 text-red-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {org.status}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_: unknown, org: Organization) => (
        <div className="flex space-x-2">
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleSwitchOrganization(org.id)}
            title="Switch to this organization"
          >
            <Settings className="h-4 w-4" />
          </CustomButton>
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleEditOrganization(org)}
          >
            <Edit className="h-4 w-4" />
          </CustomButton>
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleDeleteOrganization(org.id)}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </CustomButton>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Organizations</h1>
          <p className="text-gray-600 mt-1">Manage all organizations in the system</p>
        </div>
        <div className="flex space-x-3">
          <CustomButton onClick={handleAddOrganization}>
            <Plus className="h-4 w-4 mr-2" /> Add Organization
          </CustomButton>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search organizations..."
              className="pl-10 input-field"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex items-center text-sm text-gray-600">
            <span className="font-medium mr-2">Total Organizations:</span>
            <span>{filteredOrganizations.length}</span>
          </div>

          <div className="flex items-center text-sm text-gray-600">
            <span className="font-medium mr-2">Active:</span>
            <span>{filteredOrganizations.filter(org => org.status === 'active').length}</span>
          </div>
        </div>
      </div>

      <DataTable
        data={filteredOrganizations}
        columns={columns}
        loading={loading}
        emptyMessage="No organizations found"
        downloadFilename="organizations"
        showDownload={true}
        pageSize={25}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingOrganization ? 'Edit Organization' : 'Add New Organization'}
        size="lg"
      >
        <OrganizationForm
          organization={editingOrganization}
          onClose={() => {
            setIsModalOpen(false);
            fetchOrganizations();
          }}
        />
      </Modal>
    </div>
  );
};

export default Organizations;
