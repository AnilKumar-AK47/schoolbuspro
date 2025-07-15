import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../hooks/useDatabase';
import { Route } from '../../types';
import CustomButton from '../ui/CustomButton';
import { useToast } from '../../hooks/use-toast';
import { useAuthContext } from '../Auth/AuthContext';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';

interface RouteFormProps {
  route?: Route | null;
  onClose: () => void;
}

const RouteForm: React.FC<RouteFormProps> = ({ route, onClose }) => {
  const { routes, branches, createRoute, updateRoute } = useDatabase();
  const { toast } = useToast();
  const { profile } = useAuthContext();
  
  const [formData, setFormData] = useState({
    name: '',
    routeId: '',
    startPoint: '',
    endPoint: '',
    distance: 0,
    status: 'active' as 'active' | 'inactive',
    branchId: '',
    annualFee: 0,
    intermediateStops: [] as string[],
  });

  const [loading, setLoading] = useState(false);
  const [routeIdError, setRouteIdError] = useState('');

  useEffect(() => {
    if (route) {
      setFormData({
        name: route.name,
        routeId: route.routeId,
        startPoint: route.startPoint,
        endPoint: route.endPoint,
        distance: route.distance || 0,
        status: route.status,
        branchId: route.branchId || '',
        annualFee: route.annualFee || 0,
        intermediateStops: route.intermediateStops || [],
      });
    } else {
      // For new routes, auto-set branch for branch managers
      if (profile?.role === 'branch_manager' && profile.branchId) {
        setFormData(prev => ({ ...prev, branchId: profile.branchId }));
      }
    }
  }, [route, profile]);

  // Validate route ID for duplicates within the same branch
  const validateRouteId = (routeId: string, branchId: string) => {
    if (!routeId.trim()) {
      setRouteIdError('Route ID is required');
      return false;
    }

    // Check for duplicates within the same branch
    const duplicateRoute = routes.find(r => 
      r.routeId.toLowerCase() === routeId.toLowerCase() && 
      r.branchId === branchId &&
      r.id !== route?.id // Exclude current route when editing
    );

    if (duplicateRoute) {
      const branch = branches.find(b => b.id === branchId);
      setRouteIdError(`Route ID "${routeId}" already exists in ${branch?.name || 'this branch'}`);
      return false;
    }

    setRouteIdError('');
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profile?.role === 'admin') {
      toast({
        title: 'Permission Denied',
        description: 'Admins are not allowed to add or update routes.',
        variant: 'destructive',
      });
      return;
    }
    
    // Validate route ID before submitting
    if (!validateRouteId(formData.routeId, formData.branchId)) {
      return;
    }

    setLoading(true);

    try {
      const routeData: Omit<Route, 'id' | 'createdAt' | 'updatedAt'> = {
        name: formData.name,
        routeId: formData.routeId,
        startPoint: formData.startPoint,
        endPoint: formData.endPoint,
        distance: formData.distance || undefined,
        status: formData.status,
        branchId: formData.branchId || null,
        organizationId: profile?.organizationId || '',
        annualFee: formData.annualFee || 0,
        intermediateStops: formData.intermediateStops || [],
      };

      if (route) {
        await updateRoute({ id: route.id, data: routeData });
        toast({
          title: "Success",
          description: "Route updated successfully",
        });
      } else {
        await createRoute(routeData);
        toast({
          title: "Success",
          description: "Route created successfully",
        });
      }

      onClose();
    } catch (error) {
      console.error('Error saving route:', error);
      toast({
        title: "Error",
        description: "Failed to save route. Please check for duplicate route IDs within your branch.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const newFormData = {
      ...formData,
      [name]: name === 'distance' || name === 'annualFee' ? parseFloat(value) || 0 : value
    };
    
    setFormData(newFormData);

    // Validate route ID when it changes or when branch changes
    if (name === 'routeId' || name === 'branchId') {
      const routeIdToCheck = name === 'routeId' ? value : newFormData.routeId;
      const branchIdToCheck = name === 'branchId' ? value : newFormData.branchId;
      
      if (routeIdToCheck && branchIdToCheck) {
        validateRouteId(routeIdToCheck, branchIdToCheck);
      } else if (!routeIdToCheck) {
        setRouteIdError('');
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Info box about route ID uniqueness */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
        <p className="text-blue-800 text-sm">
          <strong>Note:</strong> Route IDs only need to be unique within each branch. 
          You can use the same route ID (like "RT001") in different branches.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-claude-700 mb-1">
            Route Name *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            className="input-field"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter route name"
          />
        </div>

        <div>
          <label htmlFor="routeId" className="block text-sm font-medium text-claude-700 mb-1">
            Route ID *
          </label>
          <input
            type="text"
            id="routeId"
            name="routeId"
            required
            className={`input-field ${routeIdError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
            value={formData.routeId}
            onChange={handleChange}
            placeholder="Enter route ID (e.g., RT001)"
          />
          {routeIdError && (
            <p className="text-red-600 text-xs mt-1">{routeIdError}</p>
          )}
          {!routeIdError && formData.routeId && formData.branchId && (
            <p className="text-green-600 text-xs mt-1">✓ Route ID is available in this branch</p>
          )}
        </div>

        <div>
          <label htmlFor="startPoint" className="block text-sm font-medium text-claude-700 mb-1">
            Start Point *
          </label>
          <input
            type="text"
            id="startPoint"
            name="startPoint"
            required
            className="input-field"
            value={formData.startPoint}
            onChange={handleChange}
            placeholder="Enter start point"
          />
        </div>

        <div>
          <label htmlFor="endPoint" className="block text-sm font-medium text-claude-700 mb-1">
            End Point *
          </label>
          <input
            type="text"
            id="endPoint"
            name="endPoint"
            required
            className="input-field"
            value={formData.endPoint}
            onChange={handleChange}
            placeholder="Enter end point"
          />
        </div>

        <div>
          <label htmlFor="distance" className="block text-sm font-medium text-claude-700 mb-1">
            Distance (km)
          </label>
          <input
            type="number"
            id="distance"
            name="distance"
            min="0"
            step="0.1"
            className="input-field"
            value={formData.distance}
            onChange={handleChange}
            placeholder="Enter distance"
          />
        </div>

        <div>
          <label htmlFor="annualFee" className="block text-sm font-medium text-claude-700 mb-1">
            Annual Fee (₹)
          </label>
          <input
            type="number"
            id="annualFee"
            name="annualFee"
            min="0"
            className="input-field"
            value={formData.annualFee}
            onChange={handleChange}
            placeholder="Enter annual fee"
          />
        </div>

        <div>
          <label htmlFor="intermediateStops" className="block text-sm font-medium text-claude-700 mb-1">
            Intermediate Stops (comma-separated)
          </label>
          <input
            type="text"
            id="intermediateStops"
            name="intermediateStops"
            className="input-field"
            value={formData.intermediateStops.join(', ')}
            onChange={(e) => {
              const stops = e.target.value.split(',').map(stop => stop.trim()).filter(Boolean);
              setFormData(prev => ({
                ...prev,
                intermediateStops: stops
              }));
            }}
            placeholder="Enter stops separated by commas"
          />
        </div>

        <div>
          <label htmlFor="branchId" className="block text-sm font-medium text-claude-700 mb-1">
            Branch {['super_admin', 'admin'].includes(profile?.role) ? '' : '*'}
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
              Routes will be assigned to your branch
            </p>
          )}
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
          disabled={!!routeIdError}
        >
          {route ? 'Update Route' : 'Add Route'}
        </CustomButton>
      </div>
    </form>
  );
};

export default RouteForm;
