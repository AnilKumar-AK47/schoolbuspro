-- Manual fix for signup issues
-- Run this in Supabase Dashboard > SQL Editor

-- 1. Drop all policies that depend on the get_user_role() function across all tables

-- Drop policies from students table (all possible variations)
DROP POLICY IF EXISTS "Admin full access to all students" ON public.students;
DROP POLICY IF EXISTS "Branch managers can manage students in their branch" ON public.students;
DROP POLICY IF EXISTS "Allow all access for admin" ON public.students;
DROP POLICY IF EXISTS "Parents can see their own children" ON public.students;
DROP POLICY IF EXISTS "Admins can manage all students" ON public.students;

-- Drop policies from profiles table (all possible variations)
DROP POLICY IF EXISTS "Admins can do everything" ON public.profiles;
DROP POLICY IF EXISTS "Branch managers can see users in their branch" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow all access for admin" ON public.profiles;
DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Branch managers can view branch users" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert during signup" ON public.profiles;

-- Drop policies from branches table (all possible variations)
DROP POLICY IF EXISTS "Allow all access for admin" ON public.branches;
DROP POLICY IF EXISTS "Branch managers can see their own branch" ON public.branches;
DROP POLICY IF EXISTS "All authenticated users can view all branches" ON public.branches;
DROP POLICY IF EXISTS "Admins can manage all branches" ON public.branches;
DROP POLICY IF EXISTS "Branch managers can see their own branch" ON public.branches;
DROP POLICY IF EXISTS "All authenticated users can view branches" ON public.branches;

-- Drop policies from routes table (all possible variations)
DROP POLICY IF EXISTS "Allow all access for admin" ON public.routes;
DROP POLICY IF EXISTS "Branch managers can manage routes in their branch" ON public.routes;
DROP POLICY IF EXISTS "Authenticated users can view routes" ON public.routes;
DROP POLICY IF EXISTS "Parents can view routes in their branch" ON public.routes;

-- Drop policies from buses table (all possible variations)
DROP POLICY IF EXISTS "Allow all access for admin" ON public.buses;
DROP POLICY IF EXISTS "Branch managers can manage buses in their branch" ON public.buses;
DROP POLICY IF EXISTS "Authenticated users can view buses" ON public.buses;
DROP POLICY IF EXISTS "Parents can view buses in their branch" ON public.buses;

-- Drop policies from payments table (all possible variations)
DROP POLICY IF EXISTS "Allow all access for admin" ON public.payments;
DROP POLICY IF EXISTS "Branch managers can manage payments in their branch" ON public.payments;
DROP POLICY IF EXISTS "Parents can see their own payments" ON public.payments;

-- Drop policies from route_changes table (all possible variations)
DROP POLICY IF EXISTS "Allow all access for admin" ON public.route_changes;
DROP POLICY IF EXISTS "Branch managers can manage route changes in their branch" ON public.route_changes;
DROP POLICY IF EXISTS "Parents can see their own route changes" ON public.route_changes;

-- 2. Now drop existing functions that might have conflicting signatures
DROP FUNCTION IF EXISTS public.get_user_role();
DROP FUNCTION IF EXISTS public.get_user_role(uuid);
DROP FUNCTION IF EXISTS public.get_user_branch_id();
DROP FUNCTION IF EXISTS public.get_user_branch_id(uuid);

-- 3. Ensure RLS is enabled but not forced (critical for signup to work)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles NO FORCE ROW LEVEL SECURITY;

-- 4. Recreate helper functions with correct signatures
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS public.user_role
LANGUAGE plpgsql STABLE SECURITY DEFINER
AS $$
DECLARE
  role public.user_role;
BEGIN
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
  SELECT branch_id into branch FROM public.profiles WHERE id = auth.uid();
  RETURN branch;
END;
$$;

-- 5. Fix the handle_new_user function to handle re-signups
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Delete any existing profile for this user (allows re-signup)
  DELETE FROM public.profiles WHERE id = NEW.id;
  
  -- Insert new profile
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

-- 6. Ensure the trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Create essential policies for profiles table (needed for signup)
-- Note: Using DO blocks to avoid "already exists" errors

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'profiles' AND policyname = 'Enable insert during signup'
  ) THEN
    CREATE POLICY "Enable insert during signup" ON public.profiles
      FOR INSERT WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'profiles' AND policyname = 'Users can view own profile'
  ) THEN
    CREATE POLICY "Users can view own profile" ON public.profiles
      FOR SELECT USING (auth.uid() = id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'profiles' AND policyname = 'Users can update own profile'
  ) THEN
    CREATE POLICY "Users can update own profile" ON public.profiles
      FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'profiles' AND policyname = 'Admins can manage all profiles'
  ) THEN
    CREATE POLICY "Admins can manage all profiles" ON public.profiles
      FOR ALL USING (get_user_role() = 'admin') 
      WITH CHECK (get_user_role() = 'admin');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'profiles' AND policyname = 'Branch managers can view branch users'
  ) THEN
    CREATE POLICY "Branch managers can view branch users" ON public.profiles
      FOR SELECT USING (
        get_user_role() = 'branch_manager' AND 
        get_user_branch_id() = profiles.branch_id
      );
  END IF;
END $$;

-- 8. Recreate essential policies for students table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'students' AND policyname = 'Admins can manage all students'
  ) THEN
    CREATE POLICY "Admins can manage all students" ON public.students
      FOR ALL USING (get_user_role() = 'admin') 
      WITH CHECK (get_user_role() = 'admin');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'students' AND policyname = 'Branch managers can manage students in their branch'
  ) THEN
    CREATE POLICY "Branch managers can manage students in their branch" ON public.students
      FOR ALL USING (
        get_user_role() = 'branch_manager' AND 
        branch_id = get_user_branch_id()
      ) WITH CHECK (
        get_user_role() = 'branch_manager' AND 
        branch_id = get_user_branch_id()
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'students' AND policyname = 'Parents can see their own children'
  ) THEN
    CREATE POLICY "Parents can see their own children" ON public.students
      FOR SELECT USING (user_id = auth.uid());
  END IF;
END $$;

-- 9. Recreate essential policies for branches table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'branches' AND policyname = 'Admins can manage all branches'
  ) THEN
    CREATE POLICY "Admins can manage all branches" ON public.branches
      FOR ALL USING (get_user_role() = 'admin') 
      WITH CHECK (get_user_role() = 'admin');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'branches' AND policyname = 'Branch managers can see their own branch'
  ) THEN
    CREATE POLICY "Branch managers can see their own branch" ON public.branches
      FOR SELECT USING (id = get_user_branch_id());
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'branches' AND policyname = 'All authenticated users can view branches'
  ) THEN
    CREATE POLICY "All authenticated users can view branches" ON public.branches
      FOR SELECT USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- 10. Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.profiles TO authenticated; 