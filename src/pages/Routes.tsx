import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Search, MapPin, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Route } from '../types';
import CustomButton from '../components/UI/CustomButton';
import Modal from '../components/UI/Modal';
import DataTable from '../components/UI/DataTable';
import RouteForm from '../components/Forms/RouteForm';
import CSVUpload from '../components/Forms/CSVUpload';

const Routes: React.FC = () => {
  const { state, dispatch } = useApp();
  const { routes } = state;
  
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

  const handleDeleteRoute = (routeId: string) => {
    if (window.confirm('Are you sure you want to delete this route?')) {
      dispatch({ type: 'DELETE_ROUTE', payload: routeId });
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingRoute(null);
  };

  const handleBulkUpload = async (csvData: any[]) => {
    try {
      const routesToAdd: Route[] = csvData.map(row => ({
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: row.name,
        routeId: row.routeId,
        startPoint: row.startPoint,
        endPoint: row.endPoint,
        monthlyFee: parseFloat(row.monthlyFee) || 0,
        distance: row.distance ? parseFloat(row.distance) : undefined,
        intermediateStops: row.intermediateStops ? row.intermediateStops.split(',').map((s: string) => s.trim()) : undefined,
        status: (row.status as 'active' | 'inactive') || 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));

      routesToAdd.forEach(route => {
        dispatch({ type: 'ADD_ROUTE', payload: route });
      });

      console.log(`Successfully uploaded ${routesToAdd.length} routes`);
    } catch (error) {
      console.error('Error processing bulk upload:', error);
      throw error;
    }
  };

  const csvTemplateHeaders = [
    'name',
    'routeId',
    'startPoint',
    'endPoint',
    'monthlyFee',
    'distance',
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
      key: 'monthlyFee',
      header: 'Monthly Fee',
      sortable: true,
      render: (value: number) => (
        <span className="font-medium text-green-600">₹{value}</span>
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
      render: (_: any, route: Route) => (
        <div className="flex space-x-2">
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
        </div>
      )
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Routes</h1>
          <p className="text-gray-600 mt-1">Manage bus routes and pricing</p>
        </div>
        <div className="flex space-x-3">
          <CustomButton variant="outline" onClick={() => setIsBulkUploadOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Bulk Upload
          </CustomButton>
          <CustomButton onClick={handleAddRoute}>
            <Plus className="h-4 w-4 mr-2" />
            Add Route
          </CustomButton>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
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
          
          <select
            className="input-field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <div className="flex items-center text-sm text-gray-600">
            <span className="font-medium mr-2">Total Routes:</span>
            <span>{filteredRoutes.length}</span>
          </div>
        </div>
      </div>

      {/* Routes Table */}
      <DataTable
        data={filteredRoutes}
        columns={columns}
        emptyMessage="No routes found"
        downloadFilename="routes"
        showDownload={true}
        pageSize={25}
      />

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
