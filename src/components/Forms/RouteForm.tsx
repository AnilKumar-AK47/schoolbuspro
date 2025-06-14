import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../hooks/useDatabase';
import { Route } from '../../types';
import CustomButton from '../UI/CustomButton';
import { useToast } from '../../hooks/use-toast';

interface RouteFormProps {
  route?: Route | null;
  onClose: () => void;
}

const RouteForm: React.FC<RouteFormProps> = ({ route, onClose }) => {
  const { createRoute, updateRoute } = useDatabase();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    name: '',
    routeId: '',
    startPoint: '',
    endPoint: '',
    monthlyFee: 0,
    distance: 0,
    intermediateStops: '',
    status: 'active' as 'active' | 'inactive',
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (route) {
      setFormData({
        name: route.name,
        routeId: route.routeId,
        startPoint: route.startPoint,
        endPoint: route.endPoint,
        monthlyFee: route.monthlyFee,
        distance: route.distance || 0,
        intermediateStops: route.intermediateStops?.join(', ') || '',
        status: route.status,
      });
    }
  }, [route]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const routeData: Omit<Route, 'id' | 'createdAt' | 'updatedAt'> = {
        name: formData.name,
        routeId: formData.routeId,
        startPoint: formData.startPoint,
        endPoint: formData.endPoint,
        monthlyFee: formData.monthlyFee,
        distance: formData.distance || undefined,
        intermediateStops: formData.intermediateStops
          ? formData.intermediateStops.split(',').map(stop => stop.trim())
          : undefined,
        status: formData.status,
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
        description: "Failed to save route",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'monthlyFee' || name === 'distance' ? parseFloat(value) || 0 : value
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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
            className="input-field"
            value={formData.routeId}
            onChange={handleChange}
            placeholder="Enter route ID"
          />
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
          <label htmlFor="monthlyFee" className="block text-sm font-medium text-claude-700 mb-1">
            Monthly Fee (₹) *
          </label>
          <input
            type="number"
            id="monthlyFee"
            name="monthlyFee"
            required
            min="0"
            step="0.01"
            className="input-field"
            value={formData.monthlyFee}
            onChange={handleChange}
            placeholder="Enter monthly fee"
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
      </div>

      <div>
        <label htmlFor="intermediateStops" className="block text-sm font-medium text-claude-700 mb-1">
          Intermediate Stops
        </label>
        <textarea
          id="intermediateStops"
          name="intermediateStops"
          rows={3}
          className="input-field"
          value={formData.intermediateStops}
          onChange={handleChange}
          placeholder="Enter stops separated by commas (e.g., Market Square, City Hall, Library)"
        />
        <p className="text-xs text-claude-500 mt-1">
          Enter multiple stops separated by commas
        </p>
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
          {route ? 'Update Route' : 'Add Route'}
        </CustomButton>
      </div>
    </form>
  );
};

export default RouteForm;
