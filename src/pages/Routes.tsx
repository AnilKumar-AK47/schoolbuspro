import React, { useState, useMemo, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, MapPin, Upload } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { Route } from '../types';
import CustomButton from '../components/ui/CustomButton';
import Modal from '../components/ui/Modal';
import DataTable from '../components/ui/DataTable';
import RouteForm from '../components/Forms/RouteForm';
import CSVUpload from '../components/Forms/CSVUpload';
import { useToast } from '../hooks/use-toast';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';
import { useApp } from '../context/AppContext';

const Routes: React.FC = () => {
  const { routes, deleteRoute, routesLoading, createRoute } = useDatabase();
  const { toast } = useToast();
  const { user } = useApp().state;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<Route | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredRoutes = useMemo(() => {
    return routes.filter(route => {
      const matchesSearch = route.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           route.routeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           route.startPoint.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           route.endPoint.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || route.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [routes, searchTerm, statusFilter]);

  const handleAddRoute = () => {
    setEditingRoute(null);
    setIsModalOpen(true);
  };

  const handleEditRoute = (route: Route) => {
    setEditingRoute(route);
    setIsModalOpen(true);
  };

  const handleDeleteRoute = async (routeId: string) => {
    if (window.confirm('Are you sure you want to delete this route?')) {
      try {
        await deleteRoute(routeId);
        toast({
          title: "Success",
          description: "Route deleted successfully",
        });
      } catch (error) {
        console.error('Error deleting route:', error);
        toast({
          title: "Error",
          description: "Failed to delete route",
          variant: "destructive",
        });
      }
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingRoute(null);
  };

  const handleBulkUpload = async (csvData: Record<string, unknown>[]) => {
    try {
      console.log('Bulk upload data:', csvData);
      const routesToCreate = csvData.map(item => ({
        name: item.name as string,
        routeId: item.routeId as string,
        startPoint: item.startPoint as string,
        endPoint: item.endPoint as string,
        distance: parseFloat(item.distance as string),
        status: item.status as 'active' | 'inactive',
        organizationId: user?.organizationId || '',
        annualFee: parseFloat(item.annualFee as string) || 0,
        intermediateStops: item.intermediateStops ? (item.intermediateStops as string).split(',').map(stop => stop.trim()) : [],
      }));

      for (const route of routesToCreate) {
        await createRoute(route);
      }

      toast({
        title: "Success",
        description: `Successfully uploaded ${csvData.length} routes`,
      });
      setIsBulkUploadOpen(false); // Close the bulk upload modal after successful upload
    } catch (error) {
      console.error('Error processing bulk upload:', error);
      toast({
        title: "Error",
        description: "Failed to upload routes. Please check the CSV format and try again.",
        variant: "destructive",
      });
    }
  };

  const csvTemplateHeaders = [
    'name',
    'routeId',
    'startPoint',
    'endPoint',
    'distance',
    'annualFee',
    'intermediateStops',
    'status'
  ];

  const columns = [
    {
      key: 'routeId',
      header: 'Route ID',
      sortable: true,
      render: (value: string) => (
        <span className="font-mono text-sm">{value}</span>
      )
    },
    {
      key: 'name',
      header: 'Route Name',
      sortable: true,
      render: (value: string) => (
        <span className="font-medium">{value}</span>
      )
    },
    {
      key: 'startPoint',
      header: 'Start Point',
      render: (value: string) => (
        <div className="flex items-center">
          <MapPin className="h-4 w-4 text-green-500 mr-1" />
          <span className="text-gray-600">{value}</span>
        </div>
      )
    },
    {
      key: 'endPoint',
      header: 'End Point',
      render: (value: string) => (
        <div className="flex items-center">
          <MapPin className="h-4 w-4 text-red-500 mr-1" />
          <span className="text-gray-600">{value}</span>
        </div>
      )
    },
    {
      key: 'distance',
      header: 'Distance',
      sortable: true,
      render: (value: number | undefined) => (
        <span className="text-gray-600">
          {value ? `${value} km` : 'N/A'}
        </span>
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
      render: (_value: unknown, route: Route) => (
        <div className="flex space-x-2">
          {user?.role !== 'admin' && (
            <>
              <CustomButton
                variant="ghost"
                size="sm"
                onClick={() => handleEditRoute(route)}
              >
                <Edit className="h-4 w-4" />
              </CustomButton>
              <CustomButton
                variant="ghost"
                size="sm"
                onClick={() => handleDeleteRoute(route.id)}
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

  if (routesLoading) {
    return <div className="flex justify-center items-center h-64">Loading routes...</div>;
  }

  return (
    <div className="h-full flex flex-col space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Routes</h1>
          <p className="text-gray-600 mt-1">Manage bus routes and pricing</p>
        </div>
        <div className="flex space-x-3">
          <CustomButton variant="outline" onClick={() => setIsBulkUploadOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Bulk Upload
          </CustomButton>
          {user?.role !== 'admin' && (
            <CustomButton onClick={handleAddRoute}>
              <Plus className="h-4 w-4 mr-2" />
              Add Route
            </CustomButton>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 flex-shrink-0">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search routes..."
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
            <span className="font-medium mr-2">Total Routes:</span>
            <span>{filteredRoutes.length}</span>
          </div>
        </div>
      </div>

      {/* Routes Table */}
      <div className="flex-1 min-h-0">
        <DataTable
          data={filteredRoutes}
          columns={columns}
          emptyMessage="No routes found"
          downloadFilename="routes"
          showDownload={true}
          pageSize={25}
        />
      </div>

      {/* Add/Edit Route Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingRoute ? 'Edit Route' : 'Add New Route'}
        size="lg"
      >
        <RouteForm
          route={editingRoute}
          onClose={handleCloseModal}
        />
      </Modal>

      {/* Bulk Upload Modal */}
      <Modal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        title="Bulk Upload Routes"
        size="lg"
      >
        <CSVUpload
          onUpload={handleBulkUpload}
          templateHeaders={csvTemplateHeaders}
          entityType="routes"
          onClose={() => setIsBulkUploadOpen(false)}
        />
      </Modal>
    </div>
  );
};

export default Routes;
