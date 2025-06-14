import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../hooks/useDatabase';
import { Bus } from '../../types';
import CustomButton from '../UI/CustomButton';
import { useToast } from '../../hooks/use-toast';

interface BusFormProps {
  bus?: Bus | null;
  onClose: () => void;
}

const BusForm: React.FC<BusFormProps> = ({ bus, onClose }) => {
  const { routes, branches, createBus, updateBus } = useDatabase();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    busId: '',
    driverName: '',
    driverPhone: '',
    capacity: 0,
    assignedRoutes: [] as string[],
    branchId: '' as string,
    maintenanceStatus: 'good' as 'good' | 'needs_service' | 'in_service',
    lastMaintenance: '',
    nextMaintenance: '',
    status: 'active' as 'active' | 'inactive',
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (bus) {
      setFormData({
        busId: bus.busId,
        driverName: bus.driverName,
        driverPhone: bus.driverPhone,
        capacity: bus.capacity,
        assignedRoutes: bus.assignedRoutes,
        branchId: bus.branchId || '',
        maintenanceStatus: bus.maintenanceStatus,
        lastMaintenance: bus.lastMaintenance ? bus.lastMaintenance.split('T')[0] : '',
        nextMaintenance: bus.nextMaintenance ? bus.nextMaintenance.split('T')[0] : '',
        status: bus.status,
      });
    }
  }, [bus]);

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
            Branch
          </label>
          <select
            id="branchId"
            name="branchId"
            className="input-field"
            value={formData.branchId}
            onChange={handleChange}
          >
            <option value="">Select Branch</option>
            {branches.filter(branch => branch.status === 'active').map(branch => (
              <option key={branch.id} value={branch.id}>
                {branch.name} ({branch.branchId})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-claude-700 mb-3">
          Assigned Routes
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-32 overflow-y-auto border border-claude-200 rounded-lg p-3">
          {routes.filter(route => route.status === 'active').map(route => (
            <label key={route.id} className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={formData.assignedRoutes.includes(route.id)}
                onChange={(e) => handleRouteChange(route.id, e.target.checked)}
                className="rounded border-claude-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-claude-700">{route.name}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="maintenanceStatus" className="block text-sm font-medium text-claude-700 mb-1">
            Maintenance Status
          </label>
          <select
            id="maintenanceStatus"
            name="maintenanceStatus"
            className="input-field"
            value={formData.maintenanceStatus}
            onChange={handleChange}
          >
            <option value="good">Good Condition</option>
            <option value="needs_service">Needs Service</option>
            <option value="in_service">In Service</option>
          </select>
        </div>

        <div>
          <label htmlFor="status" className="block text-sm font-medium text-claude-700 mb-1">
            Status
          </label>
          <select
            id="status"
            name="status"
            className="input-field"
            value={formData.status}
            onChange={handleChange}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div>
          <label htmlFor="lastMaintenance" className="block text-sm font-medium text-claude-700 mb-1">
            Last Maintenance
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
            Next Maintenance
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
          {bus ? 'Update Bus' : 'Add Bus'}
        </CustomButton>
      </div>
    </form>
  );
};

export default BusForm;
