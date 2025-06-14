
import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Search, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Bus } from '../types';
import Button from '../components/UI/Button';
import Modal from '../components/UI/Modal';
import Table from '../components/UI/Table';
import BusForm from '../components/Forms/BusForm';

const Buses: React.FC = () => {
  const { state, dispatch } = useApp();
  const { buses, routes } = state;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<Bus | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [maintenanceFilter, setMaintenanceFilter] = useState<string>('all');

  const filteredBuses = useMemo(() => {
    return buses.filter(bus => {
      const matchesSearch = bus.busId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           bus.driverName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           bus.driverPhone.includes(searchTerm);
      
      const matchesStatus = statusFilter === 'all' || bus.status === statusFilter;
      const matchesMaintenance = maintenanceFilter === 'all' || bus.maintenanceStatus === maintenanceFilter;
      
      return matchesSearch && matchesStatus && matchesMaintenance;
    });
  }, [buses, searchTerm, statusFilter, maintenanceFilter]);

  const handleAddBus = () => {
    setEditingBus(null);
    setIsModalOpen(true);
  };

  const handleEditBus = (bus: Bus) => {
    setEditingBus(bus);
    setIsModalOpen(true);
  };

  const handleDeleteBus = (busId: string) => {
    if (window.confirm('Are you sure you want to delete this bus?')) {
      dispatch({ type: 'DELETE_BUS', payload: busId });
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingBus(null);
  };

  const getRouteNames = (routeIds: string[]) => {
    return routeIds.map(id => {
      const route = routes.find(r => r.id === id);
      return route ? route.name : 'Unknown Route';
    }).join(', ') || 'No Routes Assigned';
  };

  const getMaintenanceIcon = (status: string) => {
    switch (status) {
      case 'good':
        return <CheckCircle className="h-4 w-4 text-success-500" />;
      case 'needs_service':
        return <AlertCircle className="h-4 w-4 text-warning-500" />;
      case 'in_service':
        return <Clock className="h-4 w-4 text-primary-500" />;
      default:
        return null;
    }
  };

  const columns = [
    {
      key: 'busId',
      header: 'Bus ID',
      render: (value: string) => (
        <span className="font-mono text-sm font-medium">{value}</span>
      )
    },
    {
      key: 'driverName',
      header: 'Driver',
      render: (value: string, bus: Bus) => (
        <div>
          <p className="font-medium text-claude-900">{value}</p>
          <p className="text-sm text-claude-500">{bus.driverPhone}</p>
        </div>
      )
    },
    {
      key: 'capacity',
      header: 'Capacity',
      render: (value: number) => (
        <span className="font-medium">{value} seats</span>
      )
    },
    {
      key: 'assignedRoutes',
      header: 'Assigned Routes',
      render: (value: string[]) => (
        <span className="text-claude-600 text-sm">
          {getRouteNames(value)}
        </span>
      )
    },
    {
      key: 'maintenanceStatus',
      header: 'Maintenance',
      render: (value: string) => (
        <div className="flex items-center">
          {getMaintenanceIcon(value)}
          <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
            value === 'good' ? 'bg-success-100 text-success-800' :
            value === 'needs_service' ? 'bg-warning-100 text-warning-800' :
            'bg-primary-100 text-primary-800'
          }`}>
            {value.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
          </span>
        </div>
      )
    },
    {
      key: 'nextMaintenance',
      header: 'Next Service',
      render: (value: string | undefined) => (
        <span className="text-claude-600 text-sm">
          {value ? new Date(value).toLocaleDateString() : 'Not scheduled'}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'active' ? 'bg-success-100 text-success-800' : 'bg-claude-100 text-claude-600'
        }`}>
          {value}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_: any, bus: Bus) => (
        <div className="flex space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleEditBus(bus)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleDeleteBus(bus.id)}
            className="text-danger-600 hover:text-danger-700 hover:bg-danger-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-claude-900">Buses</h1>
          <p className="text-claude-600 mt-1">Manage bus fleet and driver assignments</p>
        </div>
        <Button onClick={handleAddBus}>
          <Plus className="h-4 w-4 mr-2" />
          Add Bus
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center">
            <CheckCircle className="h-8 w-8 text-success-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-claude-600">Good Condition</p>
              <p className="text-xl font-semibold text-claude-900">
                {buses.filter(b => b.maintenanceStatus === 'good').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center">
            <AlertCircle className="h-8 w-8 text-warning-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-claude-600">Needs Service</p>
              <p className="text-xl font-semibold text-claude-900">
                {buses.filter(b => b.maintenanceStatus === 'needs_service').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center">
            <Clock className="h-8 w-8 text-primary-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-claude-600">In Service</p>
              <p className="text-xl font-semibold text-claude-900">
                {buses.filter(b => b.maintenanceStatus === 'in_service').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-claude-200 p-4">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-primary-500 rounded-full flex items-center justify-center">
              <span className="text-white font-semibold text-sm">
                {buses.reduce((sum, bus) => sum + bus.capacity, 0)}
              </span>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-claude-600">Total Capacity</p>
              <p className="text-xl font-semibold text-claude-900">
                {buses.reduce((sum, bus) => sum + bus.capacity, 0)} seats
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-claude-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-claude-400" />
            <input
              type="text"
              placeholder="Search buses..."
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
          
          <select
            className="input-field"
            value={maintenanceFilter}
            onChange={(e) => setMaintenanceFilter(e.target.value)}
          >
            <option value="all">All Maintenance</option>
            <option value="good">Good Condition</option>
            <option value="needs_service">Needs Service</option>
            <option value="in_service">In Service</option>
          </select>

          <div className="flex items-center text-sm text-claude-600">
            <span className="font-medium mr-2">Total Buses:</span>
            <span>{filteredBuses.length}</span>
          </div>
        </div>
      </div>

      {/* Buses Table */}
      <Table
        data={filteredBuses}
        columns={columns}
        emptyMessage="No buses found"
      />

      {/* Add/Edit Bus Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingBus ? 'Edit Bus' : 'Add New Bus'}
        size="lg"
      >
        <BusForm
          bus={editingBus}
          onClose={handleCloseModal}
        />
      </Modal>
    </div>
  );
};

export default Buses;
