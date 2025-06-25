
-- Update the user_role enum to include branch_manager
DROP TYPE IF EXISTS public.user_role CASCADE;
CREATE TYPE public.user_role AS ENUM ('admin', 'branch_manager', 'parent_student');

-- Update profiles table to use the new enum and add branch_id
ALTER TABLE public.profiles 
  DROP COLUMN IF EXISTS role,
  ADD COLUMN role user_role NOT NULL DEFAULT 'parent_student',
  ADD COLUMN branch_id UUID REFERENCES public.branches(id);

-- Update the handle_new_user function to use the new role enum
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'parent_student')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a security definer function to get user role and branch
CREATE OR REPLACE FUNCTION public.get_user_role_and_branch(user_id UUID)
RETURNS TABLE(role user_role, branch_id UUID)
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT p.role, p.branch_id FROM public.profiles p WHERE p.id = user_id;
$$;

-- Update RLS policies for branch-specific access

-- Update branches RLS policies
DROP POLICY IF EXISTS "Branch managers can view their branch" ON public.branches;
DROP POLICY IF EXISTS "Admins can manage all branches" ON public.branches;

CREATE POLICY "Users can view branches based on role" ON public.branches
  FOR SELECT USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR 
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager' AND 
     id = (SELECT branch_id FROM public.get_user_role_and_branch(auth.uid())))
  );

CREATE POLICY "Admins can manage all branches" ON public.branches
  FOR ALL USING ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin');

-- Update routes RLS policies
DROP POLICY IF EXISTS "Users can view routes" ON public.routes;
DROP POLICY IF EXISTS "Admins and branch managers can manage routes" ON public.routes;

CREATE POLICY "Users can view routes based on role" ON public.routes
  FOR SELECT USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager' AND 
     branch_id = (SELECT branch_id FROM public.get_user_role_and_branch(auth.uid()))) OR
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'parent_student'
  );

CREATE POLICY "Admins and branch managers can manage routes" ON public.routes
  FOR ALL USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager' AND 
     branch_id = (SELECT branch_id FROM public.get_user_role_and_branch(auth.uid())))
  );

-- Update buses RLS policies
DROP POLICY IF EXISTS "Users can view buses" ON public.buses;
DROP POLICY IF EXISTS "Admins and branch managers can manage buses" ON public.buses;

CREATE POLICY "Users can view buses based on role" ON public.buses
  FOR SELECT USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager' AND 
     branch_id = (SELECT branch_id FROM public.get_user_role_and_branch(auth.uid())))
  );

CREATE POLICY "Admins and branch managers can manage buses" ON public.buses
  FOR ALL USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager' AND 
     branch_id = (SELECT branch_id FROM public.get_user_role_and_branch(auth.uid())))
  );

-- Update students RLS policies
DROP POLICY IF EXISTS "Users can view students" ON public.students;
DROP POLICY IF EXISTS "Admins and branch managers can manage students" ON public.students;

CREATE POLICY "Users can view students based on role" ON public.students
  FOR SELECT USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager' AND 
     branch_id = (SELECT branch_id FROM public.get_user_role_and_branch(auth.uid()))) OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'parent_student' AND user_id = auth.uid())
  );

CREATE POLICY "Admins and branch managers can manage students" ON public.students
  FOR ALL USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager' AND 
     branch_id = (SELECT branch_id FROM public.get_user_role_and_branch(auth.uid())))
  );

-- Update payments RLS policies
DROP POLICY IF EXISTS "Users can view payments" ON public.payments;
DROP POLICY IF EXISTS "Admins and branch managers can manage payments" ON public.payments;

CREATE POLICY "Users can view payments based on role" ON public.payments
  FOR SELECT USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager') OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'parent_student' AND 
     student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  );

CREATE POLICY "Admins and branch managers can manage payments" ON public.payments
  FOR ALL USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager'
  );

-- Update route_changes RLS policies
DROP POLICY IF EXISTS "Users can view route changes" ON public.route_changes;
DROP POLICY IF EXISTS "Admins and branch managers can manage route changes" ON public.route_changes;

CREATE POLICY "Users can view route changes based on role" ON public.route_changes
  FOR SELECT USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager') OR
    ((SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'parent_student' AND 
     student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  );

CREATE POLICY "Admins and branch managers can manage route changes" ON public.route_changes
  FOR ALL USING (
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'admin' OR
    (SELECT role FROM public.get_user_role_and_branch(auth.uid())) = 'branch_manager'
  );
