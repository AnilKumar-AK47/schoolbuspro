-- The 'FORCE ROW LEVEL SECURITY' on the profiles table prevents the
-- handle_new_user trigger (which runs as the table owner) from creating
-- a profile for a new user upon signup. Disabling it allows the trigger
-- to bypass RLS, fixing the signup flow. RLS is still enabled for all
-- other users.
ALTER TABLE public.profiles NO FORCE ROW LEVEL SECURITY;

--
-- POLICIES FOR THE 'profiles' TABLE
--

-- 1. A policy that allows new users to be created during signup.
-- This is the most critical policy to fix the signup error.
CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- 2. A policy that allows logged-in users to view their own profile information.
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- 3. A policy that allows logged-in users to update their own profile.
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- 4. A policy that allows users with the 'admin' role to view any profile.
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.get_user_role() = 'admin');

-- 5. A policy that allows users with the 'admin' role to update any profile.
CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE USING (public.get_user_role() = 'admin');

-- Note: user_role enum already created in earlier migration 