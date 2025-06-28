-- 1. Update the handle_new_user function to set default role to branch_manager
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'branch_manager')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Fix bus visibility RLS
-- Drop the overly permissive policy that allows any authenticated user to see all buses
DROP POLICY IF EXISTS "Authenticated users can view buses" ON public.buses;

-- Add a new policy to allow parents to see buses in their assigned student's branch
CREATE POLICY "Parents can view buses in their branch" ON public.buses
FOR SELECT
USING (
  get_user_role() = 'parent_student' AND
  EXISTS (
    SELECT 1
    FROM public.students s
    WHERE s.user_id = auth.uid() AND s.branch_id = buses.branch_id
  )
);


-- 3. Fix routes visibility RLS
-- Drop the overly permissive policy that allows any authenticated user to see all routes
DROP POLICY IF EXISTS "Authenticated users can view routes" ON public.routes;

-- Add a new policy to allow parents to see routes in their assigned student's branch
CREATE POLICY "Parents can view routes in their branch" ON public.routes
FOR SELECT
USING (
  get_user_role() = 'parent_student' AND
  EXISTS (
    SELECT 1
    FROM public.students s
    WHERE s.user_id = auth.uid() AND s.branch_id = routes.branch_id
  )
); 