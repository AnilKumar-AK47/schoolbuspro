import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../hooks/useDatabase';
import { Bus } from '../../types';
import CustomButton from '../UI/CustomButton';
import { useToast } from '../../hooks/use-toast';
import { useAuthContext } from '../Auth/AuthContext';
import Select from 'react-select';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';

interface BusFormProps {
  bus?: Bus | null;
  onClose: () => void;
}

const BusForm: React.FC<BusFormProps> = ({ bus, onClose }) => {
  const { routes, branches, createBus, updateBus } = useDatabase();
  const { toast } = useToast();
  const { profile } = useAuthContext();
  
  const [formData, setFormData] = useState({
    busId: bus?.busId || '',
    driverName: bus?.driverName || '',
    driverPhone: bus?.driverPhone || '',
    capacity: bus?.capacity || 0,
    assignedRoutes: bus?.assignedRoutes || [] as string[],
    branchId: bus?.branchId || (profile?.role === 'branch_manager' && profile.branchId ? profile.branchId : '') as string,
    maintenanceStatus: bus?.maintenanceStatus || 'good' as 'good' | 'needs_service' | 'in_service',
    lastMaintenance: bus?.lastMaintenance ? bus.lastMaintenance.split('T')[0] : '',
    nextMaintenance: bus?.nextMaintenance ? bus.nextMaintenance.split('T')[0] : '',
    status: bus?.status || 'active' as 'active' | 'inactive',
  });

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const busData = {
        busId: formData.busId,
        driverName: formData.driverName,
        driverPhone: formData.driverPhone,
        capacity: formData.capacity,
        assignedRoutes: formData.assignedRoutes,
        branchId: formData.branchId || null,
        maintenanceStatus: formData.maintenanceStatus,
        lastMaintenance: formData.lastMaintenance ? `${formData.lastMaintenance}T00:00:00Z` : undefined,
        nextMaintenance: formData.nextMaintenance ? `${formData.nextMaintenance}T00:00:00Z` : undefined,
        status: formData.status,
      };

      if (bus) {
        await updateBus({ id: bus.id, data: busData });
        toast({
          title: "Success",
          description: "Bus updated successfully",
        });
      } else {
        await createBus(busData);
        toast({
          title: "Success",
          description: "Bus created successfully",
        });
      }

      onClose();
    } catch (error) {
      console.error('Error saving bus:', error);
      toast({
        title: "Error",
        description: "Failed to save bus",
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
      [name]: name === 'capacity' ? parseInt(value) || 0 : value
    }));
  };

  const handleRouteChange = (routeId: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      assignedRoutes: checked
        ? [...prev.assignedRoutes, routeId]
        : prev.assignedRoutes.filter(id => id !== routeId)
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="busId" className="block text-sm font-medium text-claude-700 mb-1">
            Bus ID *
          </label>
          <input
            type="text"
            id="busId"
            name="busId"
            required
            className="input-field"
            value={formData.busId}
            onChange={handleChange}
            placeholder="Enter bus ID"
          />
        </div>

        <div>
          <label htmlFor="capacity" className="block text-sm font-medium text-claude-700 mb-1">
            Capacity (seats) *
          </label>
          <input
            type="number"
            id="capacity"
            name="capacity"
            required
            min="1"
            className="input-field"
            value={formData.capacity}
            onChange={handleChange}
            placeholder="Enter capacity"
          />
        </div>

        <div>
          <label htmlFor="driverName" className="block text-sm font-medium text-claude-700 mb-1">
            Driver Name *
          </label>
          <input
            type="text"
            id="driverName"
            name="driverName"
            required
            className="input-field"
            value={formData.driverName}
            onChange={handleChange}
            placeholder="Enter driver name"
          />
        </div>

        <div>
          <label htmlFor="driverPhone" className="block text-sm font-medium text-claude-700 mb-1">
            Driver Phone *
          </label>
          <input
            type="tel"
            id="driverPhone"
            name="driverPhone"
            required
            className="input-field"
            value={formData.driverPhone}
            onChange={handleChange}
            placeholder="Enter driver phone"
          />
        </div>

        <div>
          <label htmlFor="branchId" className="block text-sm font-medium text-claude-700 mb-1">
            Branch {profile?.role !== 'admin' && '*'}
          </label>
          <RadixSelect.Root
            value={formData.branchId}
            onValueChange={value =>
              setFormData(prev => ({
                ...prev,
                branchId: value
              }))
            }
            disabled={profile?.role === 'branch_manager'}
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              id="branchId"
              aria-label="Branch"
            >
              <RadixSelect.Value placeholder="Select Branch" />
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
                  {branches.filter(branch => branch.status === 'active').map(branch => (
                    <RadixSelect.Item
                      key={branch.id}
                      value={branch.id}
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>
                        {branch.name} ({branch.branchId})
                      </RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                  ))}
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>
          {profile?.role === 'branch_manager' && (
            <p className="text-xs text-gray-500 mt-1">
              Buses will be assigned to your branch
            </p>
          )}
        </div>
        <div>
          <label htmlFor="assignedRoute" className="block text-sm font-medium text-claude-700 mb-1">
            Assigned Route
          </label>
          <RadixSelect.Root
            value={formData.assignedRoutes[0] || ''}
            onValueChange={value =>
              setFormData(prev => ({
                ...prev,
                assignedRoutes: value ? [value] : []
              }))
            }
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              id="assignedRoute"
              aria-label="Assigned Route"
            >
              <RadixSelect.Value placeholder="Choose a route to assign..." />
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
                  {routes.map(route => (
                    <RadixSelect.Item
                      key={route.id}
                      value={route.id}
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>
                        {route.name} ({route.routeId})
                      </RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                  ))}
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>
        </div>
        <div>
          <label htmlFor="status" className="block text-sm font-medium text-claude-700 mb-1">
            Status *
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

        <div>
          <label htmlFor="maintenanceStatus" className="block text-sm font-medium text-claude-700 mb-1">
            Maintenance Status
          </label>
          <RadixSelect.Root
            value={formData.maintenanceStatus}
            onValueChange={value =>
              setFormData(prev => ({
                ...prev,
                maintenanceStatus: value as 'good' | 'needs_service' | 'in_service'
              }))
            }
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              id="maintenanceStatus"
              aria-label="Maintenance Status"
            >
              <RadixSelect.Value placeholder="Select maintenance status" />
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

        <div>
          <label htmlFor="lastMaintenance" className="block text-sm font-medium text-claude-700 mb-1">
            Last Maintenance Date
          </label>
          <input
            type="date"
            id="lastMaintenance"
            name="lastMaintenance"
            className="input-field"
            value={formData.lastMaintenance}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="nextMaintenance" className="block text-sm font-medium text-claude-700 mb-1">
            Next Maintenance Date
          </label>
          <input
            type="date"
            id="nextMaintenance"
            name="nextMaintenance"
            className="input-field"
            value={formData.nextMaintenance}
            onChange={handleChange}
          />
        </div>
      </div>

      

      <div className="flex justify-end space-x-2 mt-6">
        <CustomButton
          type="button"
          onClick={onClose}
          variant="outline"
          className="px-4 py-2 text-sm font-medium"
        >
          Cancel
        </CustomButton>
        <CustomButton
          type="submit"
          loading={loading}
          className="px-4 py-2 text-sm font-medium"
        >
          {bus ? 'Update Bus' : 'Create Bus'}
        </CustomButton>
      </div>
    </form>
  );
};

export default BusForm;
