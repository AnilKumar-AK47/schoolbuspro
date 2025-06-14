
import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Search, Bus as BusIcon, User, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Bus } from '../types';
import CustomButton from '../components/UI/CustomButton';
import Modal from '../components/UI/Modal';
import CustomTable from '../components/UI/CustomTable';
import BusForm from '../components/Forms/BusForm';

const Buses: React.FC = () => {
  const { state, dispatch } = useApp();
  const { buses } = state;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<Bus | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [maintenanceFilter, setMaintenanceFilter] = useState<string>('all');

  const filteredBuses = useMemo(() => {
    return buses.filter(bus => {
      const matchesSearch = bus.busId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           bus.driverName.toLowerCase().includes(searchTerm.toLowerCase());
      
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

  const columns = [
    {
      key: 'busId',
      header: 'Bus ID',
      render: (value: string) => (
        <span className="font-mono text-sm">{value}</span>
      )
    },
    {
      key: 'driverName',
      header: 'Driver Name',
      render: (value: string) => (
        <div className="flex items-center space-x-2">
          <User className="h-4 w-4 text-claude-400" />
          <span className="font-medium">{value}</span>
        </div>
      )
    },
    {
      key: 'driverPhone',
      header: 'Driver Phone',
      render: (value: string) => (
        <div className="flex items-center space-x-2">
          <Phone className="h-4 w-4 text-claude-400" />
          <span className="text-claude-600">{value}</span>
        </div>
      )
    },
    {
      key: 'capacity',
      header: 'Capacity',
      render: (value: number) => (
        <span className="text-claude-600">{value}</span>
      )
    },
    {
      key: 'assignedRoutes',
      header: 'Assigned Routes',
      render: (value: string[]) => (
        <div className="flex space-x-1">
          {value.map(routeId => (
            <span key={routeId} className="px-2 py-1 rounded-full text-xs font-medium bg-claude-100 text-claude-600">
              {routeId}
            </span>
          ))}
        </div>
      )
    },
    {
      key: 'maintenanceStatus',
      header: 'Maintenance',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'good' ? 'bg-success-100 text-success-800' :
          value === 'needs_service' ? 'bg-warning-100 text-warning-800' :
          'bg-danger-100 text-danger-800'
        }`}>
          {value.replace('_', ' ')}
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
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleEditBus(bus)}
          >
            <Edit className="h-4 w-4" />
          </CustomButton>
          <CustomButton
            variant="ghost"
            size="sm"
            onClick={() => handleDeleteBus(bus.id)}
            className="text-danger-600 hover:text-danger-700 hover:bg-danger-50"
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
          <h1 className="text-2xl font-bold text-claude-900">Buses</h1>
          <p className="text-claude-600 mt-1">Manage bus fleet and driver assignments</p>
        </div>
        <CustomButton onClick={handleAddBus}>
          <Plus className="h-4 w-4 mr-2" />
          Add Bus
        </CustomButton>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-claude-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            <option value="good">Good</option>
            <option value="needs_service">Needs Service</option>
            <option value="in_service">In Service</option>
          </select>
        </div>
      </div>

      {/* Buses Table */}
      <CustomTable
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
