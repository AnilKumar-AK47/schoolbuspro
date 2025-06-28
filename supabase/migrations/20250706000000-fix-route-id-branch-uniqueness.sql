-- Fix route_id uniqueness to be per-branch instead of global
-- This allows the same route_id to exist in different branches

-- First, drop the existing unique constraint on route_id
ALTER TABLE public.routes DROP CONSTRAINT IF EXISTS routes_route_id_key;

-- Add a composite unique constraint for route_id + branch_id
-- This ensures route_id is unique within each branch, but can be duplicated across branches
ALTER TABLE public.routes ADD CONSTRAINT routes_route_id_branch_id_unique 
  UNIQUE (route_id, branch_id);

-- Add a partial unique constraint for routes without a branch (for backward compatibility)
-- This ensures that routes without a branch_id still have unique route_ids among themselves
CREATE UNIQUE INDEX routes_route_id_null_branch_unique 
  ON public.routes (route_id) 
  WHERE branch_id IS NULL;

-- Add a comment to document this change
COMMENT ON CONSTRAINT routes_route_id_branch_id_unique ON public.routes IS 
  'Ensures route_id is unique within each branch, allowing duplicate route_ids across different branches'; 