-- Comprehensive fix for signup issues
-- This migration resolves RLS policy conflicts and ensures proper user signup

-- 1. Ensure user_role enum exists (safe to run multiple times)
DO $$ BEGIN
    CREATE TYPE public.user_role AS ENUM ('admin', 'branch_manager', 'parent_student');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Ensure profiles table has the correct structure
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS role user_role NOT NULL DEFAULT 'parent_student',
ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.branches(id);

-- 3. Drop all existing conflicting policies on profiles table
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow all access for admin" ON public.profiles;
DROP POLICY IF EXISTS "Branch managers can see users in their branch" ON public.profiles;

-- 4. Ensure RLS is enabled but not forced (to allow triggers to work)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles NO FORCE ROW LEVEL SECURITY;

-- 5. Recreate the helper functions with consistent signatures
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

-- 6. Create new, clean policies for profiles table
CREATE POLICY "Enable insert for authenticated users during signup" ON public.profiles
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can manage all profiles" ON public.profiles
  FOR ALL USING (get_user_role() = 'admin') WITH CHECK (get_user_role() = 'admin');

CREATE POLICY "Branch managers can view users in their branch" ON public.profiles
  FOR SELECT USING (
    get_user_role() = 'branch_manager' AND 
    get_user_branch_id() = branch_id
  );

-- 7. Update the handle_new_user function to be more robust
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Delete any existing profile for this user (in case of re-signup)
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

-- 8. Ensure the trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 9. Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.branches TO authenticated; 