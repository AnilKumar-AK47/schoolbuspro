-- -- Diagnostic script to identify signup issues
-- -- Run this in Supabase Dashboard > SQL Editor

-- -- 1. Check if profiles table exists and its structure
-- SELECT 
--   column_name, 
--   data_type, 
--   is_nullable, 
--   column_default
-- FROM information_schema.columns 
-- WHERE table_name = 'profiles' AND table_schema = 'public'
-- ORDER BY ordinal_position;

-- -- 2. Check if user_role enum exists and its values
-- SELECT unnest(enum_range(NULL::user_role)) as role_values;

-- -- 3. Check current RLS settings on profiles table
-- SELECT 
--   schemaname,
--   tablename,
--   rowsecurity
-- FROM pg_tables 
-- WHERE tablename = 'profiles';

-- -- 4. Check current policies on profiles table
-- SELECT 
--   schemaname,
--   tablename,
--   policyname,
--   permissive,
--   roles,
--   cmd,
--   qual,
--   with_check
-- FROM pg_policies 
-- WHERE tablename = 'profiles'
-- ORDER BY policyname;

-- -- 5. Check if the trigger exists
-- SELECT 
--   trigger_name,
--   event_manipulation,
--   action_timing,
--   action_statement
-- FROM information_schema.triggers 
-- WHERE trigger_name = 'on_auth_user_created';

-- -- 6. Check if the handle_new_user function exists
-- SELECT 
--   routine_name,
--   routine_type,
--   data_type
-- FROM information_schema.routines 
-- WHERE routine_name = 'handle_new_user' AND routine_schema = 'public';

-- -- 7. Test if we can manually insert into profiles (this will help identify permission issues)
-- -- Note: This is just a test query to see what error we get
-- -- Do NOT actually run this - it's just to show the syntax
-- -- INSERT INTO public.profiles (id, email, full_name, role) VALUES 
-- -- ('00000000-0000-0000-0000-000000000000', 'test@test.com', 'Test User', 'parent_student');

-- -- 8. Check if there are any foreign key constraints that might be failing
-- SELECT
--   tc.table_name,
--   tc.constraint_name,
--   tc.constraint_type,
--   kcu.column_name,
--   ccu.table_name AS foreign_table_name,
--   ccu.column_name AS foreign_column_name
-- FROM information_schema.table_constraints AS tc
-- JOIN information_schema.key_column_usage AS kcu
--   ON tc.constraint_name = kcu.constraint_name
--   AND tc.table_schema = kcu.table_schema
-- JOIN information_schema.constraint_column_usage AS ccu
--   ON ccu.constraint_name = tc.constraint_name
--   AND ccu.table_schema = tc.table_schema
-- WHERE tc.table_name = 'profiles' AND tc.constraint_type = 'FOREIGN KEY';

-- -- 9. Check what permissions exist on profiles table
-- SELECT 
--   grantee, 
--   privilege_type 
-- FROM information_schema.role_table_grants 
-- WHERE table_name = 'profiles' AND table_schema = 'public'; 