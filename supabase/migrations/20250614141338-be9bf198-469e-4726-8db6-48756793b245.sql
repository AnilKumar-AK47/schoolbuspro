
-- Create user roles enum
CREATE TYPE public.user_role AS ENUM ('admin', 'branch_manager', 'parent_student');

-- Create user profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'parent_student',
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create branches table
CREATE TABLE public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  branch_id TEXT UNIQUE NOT NULL,
  address TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  manager_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create routes table
CREATE TABLE public.routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  route_id TEXT UNIQUE NOT NULL,
  start_point TEXT NOT NULL,
  end_point TEXT NOT NULL,
  monthly_fee DECIMAL(10,2) NOT NULL,
  distance DECIMAL(8,2),
  intermediate_stops TEXT[],
  branch_id UUID REFERENCES public.branches(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create buses table
CREATE TABLE public.buses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bus_id TEXT UNIQUE NOT NULL,
  driver_name TEXT NOT NULL,
  driver_phone TEXT NOT NULL,
  capacity INTEGER NOT NULL,
  assigned_routes UUID[] DEFAULT '{}',
  branch_id UUID REFERENCES public.branches(id),
  maintenance_status TEXT NOT NULL DEFAULT 'good' CHECK (maintenance_status IN ('good', 'needs_service', 'in_service')),
  last_maintenance DATE,
  next_maintenance DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create students table
CREATE TABLE public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  full_name TEXT NOT NULL,
  student_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  emergency_contact JSONB NOT NULL,
  assigned_route_id UUID REFERENCES public.routes(id),
  route_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_paid DECIMAL(10,2) NOT NULL DEFAULT 0,
  pending_balance DECIMAL(10,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  branch_id UUID REFERENCES public.branches(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create payments table
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id TEXT UNIQUE NOT NULL,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  student_name TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_date TIMESTAMP WITH TIME ZONE NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'online', 'bank_transfer', 'check')),
  route_id UUID REFERENCES public.routes(id),
  route_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'pending', 'failed')),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create route changes table for tracking student route history
CREATE TABLE public.route_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.students(id) NOT NULL,
  from_route_id UUID REFERENCES public.routes(id),
  to_route_id UUID REFERENCES public.routes(id),
  from_route_name TEXT,
  to_route_name TEXT,
  from_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  to_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  change_date TIMESTAMP WITH TIME ZONE NOT NULL,
  effective_month TEXT NOT NULL,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_changes ENABLE ROW LEVEL SECURITY;

-- Create security definer function to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(user_id UUID)
RETURNS user_role
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT role FROM public.profiles WHERE id = user_id;
$$;

-- Create RLS policies for profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.get_user_role(auth.uid()) = 'admin');

CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE USING (public.get_user_role(auth.uid()) = 'admin');

CREATE POLICY "Admins can insert profiles" ON public.profiles
  FOR INSERT WITH CHECK (public.get_user_role(auth.uid()) = 'admin');

-- Create RLS policies for branches
CREATE POLICY "Branch managers can view their branch" ON public.branches
  FOR SELECT USING (
    public.get_user_role(auth.uid()) = 'admin' OR 
    (public.get_user_role(auth.uid()) = 'branch_manager' AND manager_id = auth.uid())
  );

CREATE POLICY "Admins can manage all branches" ON public.branches
  FOR ALL USING (public.get_user_role(auth.uid()) = 'admin');

-- Create RLS policies for routes
CREATE POLICY "Users can view routes" ON public.routes
  FOR SELECT USING (
    public.get_user_role(auth.uid()) IN ('admin', 'branch_manager', 'parent_student')
  );

CREATE POLICY "Admins and branch managers can manage routes" ON public.routes
  FOR ALL USING (public.get_user_role(auth.uid()) IN ('admin', 'branch_manager'));

-- Create RLS policies for buses
CREATE POLICY "Users can view buses" ON public.buses
  FOR SELECT USING (
    public.get_user_role(auth.uid()) IN ('admin', 'branch_manager')
  );

CREATE POLICY "Admins and branch managers can manage buses" ON public.buses
  FOR ALL USING (public.get_user_role(auth.uid()) IN ('admin', 'branch_manager'));

-- Create RLS policies for students
CREATE POLICY "Users can view students" ON public.students
  FOR SELECT USING (
    public.get_user_role(auth.uid()) = 'admin' OR
    (public.get_user_role(auth.uid()) = 'parent_student' AND user_id = auth.uid()) OR
    public.get_user_role(auth.uid()) = 'branch_manager'
  );

CREATE POLICY "Admins and branch managers can manage students" ON public.students
  FOR ALL USING (public.get_user_role(auth.uid()) IN ('admin', 'branch_manager'));

-- Create RLS policies for payments
CREATE POLICY "Users can view payments" ON public.payments
  FOR SELECT USING (
    public.get_user_role(auth.uid()) = 'admin' OR
    public.get_user_role(auth.uid()) = 'branch_manager' OR
    (public.get_user_role(auth.uid()) = 'parent_student' AND 
     student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  );

CREATE POLICY "Admins and branch managers can manage payments" ON public.payments
  FOR ALL USING (public.get_user_role(auth.uid()) IN ('admin', 'branch_manager'));

-- Create RLS policies for route changes
CREATE POLICY "Users can view route changes" ON public.route_changes
  FOR SELECT USING (
    public.get_user_role(auth.uid()) = 'admin' OR
    public.get_user_role(auth.uid()) = 'branch_manager' OR
    (public.get_user_role(auth.uid()) = 'parent_student' AND 
     student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  );

CREATE POLICY "Admins and branch managers can manage route changes" ON public.route_changes
  FOR ALL USING (public.get_user_role(auth.uid()) IN ('admin', 'branch_manager'));

-- Create trigger function for automatic user profile creation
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

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable real-time for all tables
ALTER TABLE public.profiles REPLICA IDENTITY FULL;
ALTER TABLE public.branches REPLICA IDENTITY FULL;
ALTER TABLE public.routes REPLICA IDENTITY FULL;
ALTER TABLE public.buses REPLICA IDENTITY FULL;
ALTER TABLE public.students REPLICA IDENTITY FULL;
ALTER TABLE public.payments REPLICA IDENTITY FULL;
ALTER TABLE public.route_changes REPLICA IDENTITY FULL;

-- Add tables to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.branches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.routes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.buses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.students;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.route_changes;
