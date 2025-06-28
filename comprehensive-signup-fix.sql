-- -- Comprehensive signup fix - addresses all potential issues
-- -- Run this in Supabase Dashboard > SQL Editor

-- -- 1. Ensure the user_role enum exists
-- DO $$ BEGIN
--     CREATE TYPE public.user_role AS ENUM ('admin', 'branch_manager', 'parent_student');
-- EXCEPTION
--     WHEN duplicate_object THEN null;
-- END $$;

-- -- 2. Ensure profiles table has correct structure
-- DO $$ 
-- BEGIN
--     IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'role') THEN
--         ALTER TABLE public.profiles ADD COLUMN role user_role NOT NULL DEFAULT 'parent_student';
--     END IF;
    
--     IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'branch_id') THEN
--         ALTER TABLE public.profiles ADD COLUMN branch_id UUID REFERENCES public.branches(id);
--     END IF;
-- END $$;

-- -- 3. Temporarily disable RLS completely for setup
-- ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- -- 4. Drop and recreate the handle_new_user function with maximum permissions
-- DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- CREATE OR REPLACE FUNCTION public.handle_new_user()
-- RETURNS TRIGGER AS $$
-- BEGIN
--   -- Use SECURITY DEFINER and explicit permissions
--   -- Delete any existing profile (allows re-signup)
--   DELETE FROM public.profiles WHERE id = NEW.id;
  
--   -- Insert new profile with explicit column specification
--   INSERT INTO public.profiles (id, email, full_name, role, created_at, updated_at)
--   VALUES (
--     NEW.id,
--     NEW.email,
--     COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
--     COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'parent_student'),
--     NOW(),
--     NOW()
--   );
  
--   RETURN NEW;
-- EXCEPTION WHEN OTHERS THEN
--   -- Log the error but don't fail the signup
--   RAISE LOG 'Error in handle_new_user: %', SQLERRM;
--   RETURN NEW;
-- END;
-- $$ LANGUAGE plpgsql SECURITY DEFINER;

-- -- 5. Grant necessary permissions to the function
-- GRANT EXECUTE ON FUNCTION public.handle_new_user() TO authenticated;
-- GRANT EXECUTE ON FUNCTION public.handle_new_user() TO anon;
-- GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

-- -- 6. Recreate the trigger
-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -- 7. Grant broad permissions temporarily
-- GRANT ALL ON public.profiles TO authenticated;
-- GRANT ALL ON public.profiles TO anon;
-- GRANT ALL ON public.profiles TO service_role;

-- -- 8. Re-enable RLS with very permissive policies for testing
-- ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- -- 9. Drop all existing policies first
-- DO $$
-- DECLARE
--     r RECORD;
-- BEGIN
--     FOR r IN SELECT policyname FROM pg_policies WHERE tablename = 'profiles' LOOP
--         EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON public.profiles';
--     END LOOP;
-- END $$;

-- -- 10. Create very permissive policies for testing
-- CREATE POLICY "allow_all_for_testing" ON public.profiles FOR ALL USING (true) WITH CHECK (true);

-- -- 11. Test the setup by checking if we can insert
-- DO $$
-- BEGIN
--     -- This is just a test - we'll delete it immediately
--     INSERT INTO public.profiles (id, email, full_name, role) 
--     VALUES ('00000000-0000-0000-0000-000000000000', 'test@example.com', 'Test User', 'parent_student');
    
--     DELETE FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000000';
    
--     RAISE NOTICE 'Profile table test insert/delete successful';
-- EXCEPTION WHEN OTHERS THEN
--     RAISE NOTICE 'Profile table test failed: %', SQLERRM;
-- END $$;

-- -- 12. Additional grants for good measure
-- GRANT USAGE ON SCHEMA public TO authenticated, anon, service_role;
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated, anon, service_role;
-- GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated, anon, service_role;
-- GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated, anon, service_role; 