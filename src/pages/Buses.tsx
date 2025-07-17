import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Search, User, Phone, Upload, Building } from 'lucide-react';
import { useDatabase } from '../hooks/useDatabase';
import { Bus } from '../types';
import CustomButton from '../components/ui/CustomButton';
import Modal from '../components/ui/Modal';
import DataTable from '../components/ui/DataTable';
import BusForm from '../components/Forms/BusForm';
import CSVUpload from '../components/Forms/CSVUpload';
import { useToast } from '../hooks/use-toast';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';
import { busesService } from '../services/database';
import { useApp } from '../context/AppContext';

interface CSVBusRow {
  busId: string;
  driverName: string;
  driverPhone: string;
  capacity: string;
  assignedRoutes: string;
  branchId: string;
  maintenanceStatus: 'good' | 'needs_service' | 'in_service';
  lastMaintenance: string;
  nextMaintenance: string;
  status: 'active' | 'inactive';
}

const Buses: React.FC = () => {
  const { buses, branches, routes, deleteBus, updateBus } = useDatabase();
  const { toast } = useToast();
  const { user } = useApp().state;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<Bus | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [maintenanceFilter, setMaintenanceFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');

  const filteredBuses = useMemo(() => {
    return buses.filter(bus => {
      const matchesSearch = bus.busId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           bus.driverName.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || bus.status === statusFilter;
      const matchesMaintenance = maintenanceFilter === 'all' || bus.maintenanceStatus === maintenanceFilter;
      const matchesBranch = branchFilter === 'all' || bus.branchId === branchFilter;
      
      return matchesSearch && matchesStatus && matchesMaintenance && matchesBranch;
    });
  }, [buses, searchTerm, statusFilter, maintenanceFilter, branchFilter]);

  const handleAddBus = () => {
    setEditingBus(null);
    setIsModalOpen(true);
  };

  const handleEditBus = (bus: Bus) => {
    setEditingBus(bus);
    setIsModalOpen(true);
  };

  const handleDeleteBus = async (busId: string) => {
    if (window.confirm('Are you sure you want to delete this bus?')) {
      try {
        await deleteBus(busId);
        toast({
          title: "Success",
          description: "Bus deleted successfully",
        });
      } catch (error) {
        console.error('Error deleting bus:', error);
        toast({
          title: "Error",
          description: "Failed to delete bus",
          variant: "destructive",
        });
      }
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingBus(null);
  };

  const handleBulkUpload = async (csvData: CSVBusRow[]) => {
    try {
      // Process each bus from CSV
      for (const row of csvData) {
        const busData: Omit<Bus, 'id' | 'createdAt' | 'updatedAt'> = {
          busId: row.busId,
          driverName: row.driverName,
          driverPhone: row.driverPhone,
          capacity: parseInt(row.capacity) || 0,
          assignedRoutes: row.assignedRoutes ? row.assignedRoutes.split(',').map((s: string) => s.trim()) : [],
          branchId: row.branchId || null,
          organizationId: user?.organizationId || '',
          maintenanceStatus: (row.maintenanceStatus as 'good' | 'needs_service' | 'in_service') || 'good',
          lastMaintenance: row.lastMaintenance ? `${row.lastMaintenance}T00:00:00Z` : undefined,
          nextMaintenance: row.nextMaintenance ? `${row.nextMaintenance}T00:00:00Z` : undefined,
          status: (row.status as 'active' | 'inactive') || 'active',
        };

        // Create bus in database
        await busesService.create(busData);
      }

      toast({
        title: "Success",
        description: `Successfully uploaded ${csvData.length} buses`,
      });
    } catch (error) {
      console.error('Error processing bulk upload:', error);
      toast({
        title: "Error",
        description: "Failed to upload buses. Please check the CSV format and try again.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleCleanupOrphanedRoutes = async () => {
    if (!window.confirm('This will remove invalid route assignments from all buses. Continue?')) {
      return;
    }

    try {
      const validRouteIds = routes.map(r => r.id);
      let updatedCount = 0;

      for (const bus of buses) {
        const originalRoutes = bus.assignedRoutes;
        const validRoutes = originalRoutes.filter(routeId => validRouteIds.includes(routeId));
        
        if (validRoutes.length !== originalRoutes.length) {
          await updateBus({ id: bus.id, data: { assignedRoutes: validRoutes } });
          updatedCount++;
        }
      }

      toast({
        title: "Cleanup Complete",
        description: `Updated ${updatedCount} buses by removing orphaned route references.`,
      });
    } catch (error) {
      console.error('Error cleaning up orphaned routes:', error);
      toast({
        title: "Error",
        description: "Failed to cleanup orphaned routes",
        variant: "destructive",
      });
    }
  };

  const csvTemplateHeaders = [
    'busId',
    'driverName',
    'driverPhone',
    'capacity',
    'assignedRoutes',
    'branchId',
    'maintenanceStatus',
    'lastMaintenance',
    'nextMaintenance',
    'status'
  ];

  const columns = [
    {
      key: 'busId',
      header: 'Bus ID',
      sortable: true,
      render: (value: string) => (
        <span className="font-mono text-sm">{value}</span>
      )
    },
    {
      key: 'driverName',
      header: 'Driver Name',
      className: 'w-[120px]',
      sortable: true,
      render: (value: string) => (
        <div className="flex items-center space-x-2">
          <User className="h-4 w-4 text-gray-400" />
          <span className="font-medium whitespace-nowrap">{value}</span>
        </div>
      )
    },
    {
      key: 'driverPhone',
      header: 'Driver Phone',
      render: (value: string) => (
        <div className="flex items-center space-x-2">
          <Phone className="h-4 w-4 text-gray-400" />
          <span className="text-gray-600">{value}</span>
        </div>
      )
    },
    {
      key: 'branchId',
      header: 'Branch',
      className: 'w-[120px]',
      render: (value: string, bus: Bus) => {
        const branch = branches.find(b => b.id === value);
        return branch ? (
          <div className="flex items-center space-x-2">
            <Building className="h-4 w-4 text-blue-500" />
            <span className="text-gray-600 whitespace-nowrap">{branch.name}</span>
          </div>
        ) : (
          <span className="text-gray-400">No Branch</span>
        );
      }
    },
    {
      key: 'capacity',
      header: 'Capacity',
      sortable: true,
      render: (value: number) => (
        <span className="text-gray-600">{value}</span>
      )
    },
    {
      key: 'assignedRoutes',
      header: 'Assigned Routes',
      className: 'w-[120px]',
      render: (value: string[], bus: Bus) => (
        <div className="flex flex-wrap gap-1">
          {value.length > 0 ? value.map(routeId => {
            const route = routes.find(r => r.id === routeId);
            if (route) {
              return (
                <span key={routeId} className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 whitespace-nowrap">
                  {route.name}
                </span>
              );
            } else {
              // Route doesn't exist - show warning
              return (
                <span key={routeId} className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-300">
                  Route Not Found
                </span>
              );
            }
          }) : (
            <span className="text-gray-400 text-sm">No routes assigned</span>
          )}
        </div>
      )
    },
    {
      key: 'maintenanceStatus',
      header: 'Maintenance',
      sortable: true,
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'good' ? 'bg-green-100 text-green-800' :
          value === 'needs_service' ? 'bg-yellow-100 text-yellow-800' :
          'bg-red-100 text-red-800'
        }`}>
          {value.replace('_', ' ')}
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
      render: (_: unknown, bus: Bus) => (
        <div className="flex space-x-2">
          {user?.role !== 'admin' && (
            <>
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

  return (
    <div className="h-full flex flex-col space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Buses</h1>
          <p className="text-gray-600 mt-1">Manage bus fleet and driver assignments</p>
        </div>
        <div className="flex space-x-3">
          <CustomButton variant="outline" onClick={() => setIsBulkUploadOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Bulk Upload
          </CustomButton>
          <CustomButton
            variant="outline"
            onClick={handleCleanupOrphanedRoutes}
            className="text-orange-600 border-orange-300 hover:bg-orange-50"
          >
            Clean Up Data
          </CustomButton>
          {user?.role !== 'admin' && (
            <CustomButton onClick={handleAddBus}>
              <Plus className="h-4 w-4 mr-2" />
              Add Bus
            </CustomButton>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 flex-shrink-0">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search buses..."
              className="pl-10 input-field"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <RadixSelect.Root
            value={branchFilter}
            onValueChange={value => setBranchFilter(value)}
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              aria-label="Branch Filter"
            >
              <RadixSelect.Value placeholder="All Branches" />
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
                    <RadixSelect.ItemText>All Branches</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  {branches.map(branch => (
                    <RadixSelect.Item
                      key={branch.id}
                      value={branch.id}
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>{branch.name}</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                  ))}
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>
          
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
          
          <RadixSelect.Root
            value={maintenanceFilter}
            onValueChange={value => setMaintenanceFilter(value)}
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              aria-label="Maintenance Filter"
            >
              <RadixSelect.Value placeholder="All Maintenance" />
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
                    <RadixSelect.ItemText>All Maintenance</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="good"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Good</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="needs_service"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Needs Service</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="in_service"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>In Service</RadixSelect.ItemText>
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

      {/* Buses Table */}
      <div className="flex-1 min-h-0">
        <DataTable
          data={filteredBuses}
          columns={columns}
          emptyMessage="No buses found"
          downloadFilename="buses"
          showDownload={true}
          pageSize={25}
        />
      </div>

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

      {/* Bulk Upload Modal */}
      <Modal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        title="Bulk Upload Buses"
        size="lg"
      >
        <CSVUpload
          onUpload={handleBulkUpload}
          templateHeaders={csvTemplateHeaders}
          entityType="buses"
          onClose={() => setIsBulkUploadOpen(false)}
        />
      </Modal>
    </div>
  );
};

export default Buses;
