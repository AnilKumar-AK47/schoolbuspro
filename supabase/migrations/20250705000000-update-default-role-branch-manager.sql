-- Update default role to branch_manager and handle branch selection in signup
-- This migration changes the default role from parent_student to branch_manager
-- and updates the handle_new_user function to process branch_id from signup

-- 1. Update the profiles table default role to branch_manager
ALTER TABLE public.profiles 
ALTER COLUMN role SET DEFAULT 'branch_manager'::user_role;

-- 2. Update the handle_new_user function to handle branch_id and set branch_manager as default
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Delete any existing profile for this user (in case of re-signup)
  DELETE FROM public.profiles WHERE id = NEW.id;
  
  -- Insert new profile with branch_manager as default role and branch_id from metadata
  INSERT INTO public.profiles (id, email, full_name, role, branch_id)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'branch_manager'),
    (NEW.raw_user_meta_data->>'branch_id')::uuid
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Ensure the trigger exists (should already exist from previous migration)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user(); 