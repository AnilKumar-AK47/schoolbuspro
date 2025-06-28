-- 1. Create user role enum
DO $$ BEGIN
    CREATE TYPE public.user_role AS ENUM ('admin', 'branch_manager', 'parent_student');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;


-- 2. Add role and branch_id to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS role user_role NOT NULL DEFAULT 'parent_student',
ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.branches(id);

-- 3. Update the handle_new_user function
-- The branch_id will have to be set manually after creation.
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

-- 4. Create helper functions for RLS
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS public.user_role
LANGUAGE plpgsql STABLE SECURITY DEFINER
AS $$
DECLARE
  role public.user_role;
BEGIN
  -- This function is security definer, so it runs as the user who defined it (postgres)
  -- and can bypass RLS.
  SELECT p.role into role FROM public.profiles p WHERE p.id = auth.uid();
  RETURN role;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_branch_id()
RETURNS UUID
LANGUAGE plpgsql STABLE SECURITY DEFINER
AS $$
DECLARE
  branch UUID;
BEGIN
  -- This function is security definer to bypass RLS on profiles table.
  SELECT branch_id into branch FROM public.profiles WHERE id = auth.uid();
  RETURN branch;
END;
$$;


-- 5. Enable RLS and create policies

-- PROFILES
-- Drop old policies from previous migrations
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;
-- New policies for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access for admin" ON public.profiles FOR ALL USING (get_user_role() = 'admin') WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "Branch managers can see users in their branch" ON public.profiles FOR SELECT USING (get_user_branch_id() = branch_id);
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);


-- BRANCHES
DROP POLICY IF EXISTS "Branch managers can view their branch" ON public.branches;
DROP POLICY IF EXISTS "Admins can manage all branches" ON public.branches;
DROP POLICY IF EXISTS "All authenticated users can view all branches" ON public.branches;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches FORCE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access for admin" ON public.branches FOR ALL USING (get_user_role() = 'admin') WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "Branch managers can see their own branch" ON public.branches FOR SELECT USING (id = get_user_branch_id());
CREATE POLICY "All authenticated users can view all branches" ON public.branches FOR SELECT USING (auth.role() = 'authenticated');


-- STUDENTS
DROP POLICY IF EXISTS "Users can view students" ON public.students;
DROP POLICY IF EXISTS "Admins and branch managers can manage students" ON public.students;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students FORCE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access for admin" ON public.students FOR ALL USING (get_user_role() = 'admin') WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "Branch managers can manage students in their branch" ON public.students FOR ALL USING (branch_id = get_user_branch_id()) WITH CHECK (branch_id = get_user_branch_id());
CREATE POLICY "Parents can see their own children" ON public.students FOR SELECT USING (user_id = auth.uid());


-- ROUTES
DROP POLICY IF EXISTS "Users can view routes" ON public.routes;
DROP POLICY IF EXISTS "Admins and branch managers can manage routes" ON public.routes;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes FORCE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access for admin" ON public.routes FOR ALL USING (get_user_role() = 'admin') WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "Branch managers can manage routes in their branch" ON public.routes FOR ALL USING (branch_id = get_user_branch_id()) WITH CHECK (branch_id = get_user_branch_id());
CREATE POLICY "Authenticated users can view routes" ON public.routes FOR SELECT USING (auth.role() = 'authenticated');


-- BUSES
DROP POLICY IF EXISTS "Users can view buses" ON public.buses;
DROP POLICY IF EXISTS "Admins and branch managers can manage buses" ON public.buses;
ALTER TABLE public.buses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buses FORCE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access for admin" ON public.buses FOR ALL USING (get_user_role() = 'admin') WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "Branch managers can manage buses in their branch" ON public.buses FOR ALL USING (branch_id = get_user_branch_id()) WITH CHECK (branch_id = get_user_branch_id());
CREATE POLICY "Authenticated users can view buses" ON public.buses FOR SELECT USING (auth.role() = 'authenticated');


-- PAYMENTS
DROP POLICY IF EXISTS "Users can view payments" ON public.payments;
DROP POLICY IF EXISTS "Admins and branch managers can manage payments" ON public.payments;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments FORCE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access for admin" ON public.payments FOR ALL USING (get_user_role() = 'admin') WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "Branch managers can manage payments in their branch" ON public.payments FOR ALL
  USING (
    (get_user_role() = 'branch_manager') AND
    (EXISTS (SELECT 1 FROM students WHERE students.id = payments.student_id AND students.branch_id = get_user_branch_id()))
  )
  WITH CHECK (
    (get_user_role() = 'branch_manager') AND
    (EXISTS (SELECT 1 FROM students WHERE students.id = payments.student_id AND students.branch_id = get_user_branch_id()))
  );
CREATE POLICY "Parents can see their own payments" ON public.payments FOR SELECT
  USING (
    (get_user_role() = 'parent_student') AND
    (EXISTS (SELECT 1 FROM students WHERE students.id = payments.student_id AND students.user_id = auth.uid()))
  );


-- ROUTE_CHANGES
DROP POLICY IF EXISTS "Users can view route changes" ON public.route_changes;
DROP POLICY IF EXISTS "Admins and branch managers can manage route changes" ON public.route_changes;
ALTER TABLE public.route_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_changes FORCE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access for admin" ON public.route_changes FOR ALL USING (get_user_role() = 'admin') WITH CHECK (get_user_role() = 'admin');
CREATE POLICY "Branch managers can manage route changes in their branch" ON public.route_changes FOR ALL
  USING (
    (get_user_role() = 'branch_manager') AND
    (EXISTS (SELECT 1 FROM students WHERE students.id = route_changes.student_id AND students.branch_id = get_user_branch_id()))
  )
  WITH CHECK (
    (get_user_role() = 'branch_manager') AND
    (EXISTS (SELECT 1 FROM students WHERE students.id = route_changes.student_id AND students.branch_id = get_user_branch_id()))
  );
CREATE POLICY "Parents can see their own route changes" ON public.route_changes FOR SELECT
  USING (
    (get_user_role() = 'parent_student') AND
    (EXISTS (SELECT 1 FROM students WHERE students.id = route_changes.student_id AND students.user_id = auth.uid()))
  ); 