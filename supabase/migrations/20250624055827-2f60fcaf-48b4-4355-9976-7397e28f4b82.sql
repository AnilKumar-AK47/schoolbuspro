
-- Add assigned_bus_id column to students table
ALTER TABLE public.students 
ADD COLUMN assigned_bus_id UUID REFERENCES public.buses(id);
