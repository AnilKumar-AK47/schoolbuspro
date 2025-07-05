import { supabase } from "@/integrations/supabase/client";
import { Student, Route, Bus, Branch, Payment, FeeSlab } from "../types";
import { toCamelCaseTyped, toSnakeCaseTyped } from "@/lib/utils";

// Helper function to get current user info
export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, branch_id')
    .eq('id', user.id)
    .single();
    
  return { user, profile };
};

// Students
export const studentsService = {
  async getAll(): Promise<Student[]> {
    const userInfo = await getCurrentUser();
    
    let query = supabase.from('students').select('*');
    
    // Add branch filtering for non-admin users
    if (userInfo?.profile?.role !== 'admin' && userInfo?.profile?.branch_id) {
      query = query.eq('branch_id', userInfo.profile.branch_id);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    // Add empty routeChangeHistory for each student since it's not stored in this table
    return (data || []).map(student => ({
      ...toCamelCaseTyped<Student>(student as object),
      routeChangeHistory: [] // Route changes are stored in separate table
    }));
  },

  async create(student: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>) {
    const userInfo = await getCurrentUser();
    
    // Remove routeChangeHistory from the data sent to database
    const { routeChangeHistory, ...studentData } = student;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(studentData) as any;
    
    // Auto-assign branch_id for non-admin users
    if (userInfo?.profile?.role !== 'admin' && userInfo?.profile?.branch_id && !snakeData['branch_id']) {
      snakeData['branch_id'] = userInfo.profile.branch_id;
    }
    
    const { data, error } = await supabase
      .from('students')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return {
      ...toCamelCaseTyped<Student>(data as object),
      routeChangeHistory: [] // Route changes are stored in separate table
    };
  },

  async update(id: string, student: Partial<Student>) {
    // Remove routeChangeHistory from the data sent to database
    const { routeChangeHistory, ...studentData } = student;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(studentData) as any;
    snakeData['updated_at'] = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('students')
      .update(snakeData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      ...toCamelCaseTyped<Student>(data as object),
      routeChangeHistory: [] // Route changes are stored in separate table
    };
  },

  async delete(id: string) {
    console.log('Database service: Attempting to delete student with ID:', id);
    
    // Check current user role
    const userInfo = await getCurrentUser();
    console.log('Current user info:', userInfo);
    
    // First check if the student exists
    const { data: student, error: fetchError } = await supabase
      .from('students')
      .select('id, full_name, branch_id')
      .eq('id', id)
      .single();
    
    if (fetchError) {
      console.error('Error fetching student before delete:', fetchError);
      throw new Error(`Failed to find student: ${fetchError.message}`);
    }
    
    if (!student) {
      throw new Error('Student not found');
    }
    
    console.log('Student found for deletion:', student);
    
    // Check if student has any payments
    const { data: payments, error: paymentsError } = await supabase
      .from('payments')
      .select('id')
      .eq('student_id', id);
      
    if (paymentsError) {
      console.error('Error checking payments:', paymentsError);
      throw new Error(`Failed to check student payments: ${paymentsError.message}`);
    }
    
    if (payments && payments.length > 0) {
      throw new Error(`Cannot delete student "${student.full_name}" because they have ${payments.length} payment record(s). Please archive the student instead or contact admin to handle payment records.`);
    }
    
    // Attempt the delete
    const { error } = await supabase
      .from('students')
      .delete()
      .eq('id', id);
      
    if (error) {
      console.error('Delete error:', error);
      
      // Check if it's an RLS policy error
      if (error.code === 'PGRST301' || error.message.includes('row-level security')) {
        throw new Error(`Permission denied: User role '${userInfo?.profile?.role}' cannot delete this student. Please check your permissions.`);
      }
      
      // Check for foreign key constraint violations
      if (error.code === '23503') {
        throw new Error(`Cannot delete student "${student.full_name}" because they have associated records (payments, route changes, etc.). Please archive the student instead.`);
      }
      
      throw new Error(`Failed to delete student: ${error.message}`);
    }
    
    console.log('Student deleted successfully');
  }
};

// Routes
export const routesService = {
  async getAll(): Promise<Route[]> {
    const userInfo = await getCurrentUser();
    
    let query = supabase.from('routes').select('*');
    
    // Add branch filtering for non-admin users
    if (userInfo?.profile?.role !== 'admin' && userInfo?.profile?.branch_id) {
      query = query.eq('branch_id', userInfo.profile.branch_id);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(route => toCamelCaseTyped<Route>(route as object));
  },

  async create(route: Omit<Route, 'id' | 'createdAt' | 'updatedAt'>) {
    const userInfo = await getCurrentUser();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(route) as any;
    
    // Auto-assign branch_id for non-admin users
    if (userInfo?.profile?.role !== 'admin' && userInfo?.profile?.branch_id && !snakeData['branch_id']) {
      snakeData['branch_id'] = userInfo.profile.branch_id;
    }
    
    const { data, error } = await supabase
      .from('routes')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<Route>(data as object);
  },

  async update(id: string, route: Partial<Route>) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(route) as any;
    snakeData['updated_at'] = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('routes')
      .update(snakeData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<Route>(data as object);
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('routes')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};

// Buses
export const busesService = {
  async getAll(): Promise<Bus[]> {
    const userInfo = await getCurrentUser();
    
    let query = supabase.from('buses').select('*');
    
    // Add branch filtering for non-admin users
    if (userInfo?.profile?.role !== 'admin' && userInfo?.profile?.branch_id) {
      query = query.eq('branch_id', userInfo.profile.branch_id);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(bus => toCamelCaseTyped<Bus>(bus as object));
  },

  async create(bus: Omit<Bus, 'id' | 'createdAt' | 'updatedAt'>) {
    const userInfo = await getCurrentUser();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(bus) as any;
    
    // Auto-assign branch_id for non-admin users
    if (userInfo?.profile?.role !== 'admin' && userInfo?.profile?.branch_id && !snakeData['branch_id']) {
      snakeData['branch_id'] = userInfo.profile.branch_id;
    }
    
    const { data, error } = await supabase
      .from('buses')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<Bus>(data as object);
  },

  async update(id: string, bus: Partial<Bus>) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(bus) as any;
    snakeData['updated_at'] = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('buses')
      .update(snakeData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<Bus>(data as object);
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('buses')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};

// Branches
export const branchesService = {
  async getAll(): Promise<Branch[]> {
    const userInfo = await getCurrentUser();
    
    let query = supabase.from('branches').select('*');
    
    // Branch managers can only see their own branch, super_admin and admin see all
    if (userInfo?.profile?.role === 'branch_manager' && userInfo?.profile?.branch_id) {
      query = query.eq('id', userInfo.profile.branch_id);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(branch => toCamelCaseTyped<Branch>(branch as object));
  },

  async create(branch: Omit<Branch, 'id' | 'createdAt' | 'updatedAt'>) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(branch) as any;
    const { data, error } = await supabase
      .from('branches')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<Branch>(data as object);
  },

  async update(id: string, branch: Partial<Branch>) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(branch) as any;
    snakeData['updated_at'] = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('branches')
      .update(snakeData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<Branch>(data as object);
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('branches')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};

// Payments
export const paymentsService = {
  async getAll(): Promise<Payment[]> {
    const userInfo = await getCurrentUser();
    
    let query;
    
    // Add branch filtering for non-admin users by joining with students table
    if (userInfo?.profile?.role !== 'admin' && userInfo?.profile?.branch_id) {
      // Filter payments based on student's branch_id
      query = supabase
        .from('payments')
        .select(`
          *,
          students!inner(branch_id)
        `)
        .eq('students.branch_id', userInfo.profile.branch_id);
    } else {
      query = supabase.from('payments').select('*');
    }
    
    const { data, error } = await query;
    if (error) throw error;
    
    // Clean up the data structure - remove the nested students object if it exists
    return (data || []).map(payment => {
      const { students, ...cleanPayment } = payment as Record<string, unknown>;
      return toCamelCaseTyped<Payment>(cleanPayment as object);
    });
  },

  async searchByReceiptNumber(receiptNumber: string): Promise<Payment[]> {
    const userInfo = await getCurrentUser();
    
    let query;
    
    // Add branch filtering for non-admin users by joining with students table
    if (userInfo?.profile?.role !== 'admin' && userInfo?.profile?.branch_id) {
      // Filter payments based on student's branch_id and search by both receipt_number and transaction_id
      query = supabase
        .from('payments')
        .select(`
          *,
          students!inner(branch_id)
        `)
        .eq('students.branch_id', userInfo.profile.branch_id)
        .or(`receipt_number.ilike.%${receiptNumber}%,transaction_id.ilike.%${receiptNumber}%`);
    } else {
      query = supabase
        .from('payments')
        .select('*')
        .or(`receipt_number.ilike.%${receiptNumber}%,transaction_id.ilike.%${receiptNumber}%`);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    
    // Clean up the data structure - remove the nested students object if it exists
    return (data || []).map(payment => {
      const { students, ...cleanPayment } = payment as Record<string, unknown>;
      return toCamelCaseTyped<Payment>(cleanPayment as object);
    });
  },

  async create(payment: Omit<Payment, 'id' | 'createdAt'>) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(payment) as any;
    const { data, error } = await supabase
      .from('payments')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<Payment>(data as object);
  }
};


// Fee Slabs
export const feeSlabsService = {
  async getAll(): Promise<FeeSlab[]> {
    const { data, error } = await supabase.from('fee_slabs').select('*');
    if (error) throw error;
    return (data || []).map(slab => toCamelCaseTyped<FeeSlab>(slab as object));
  },

  async create(slab: Omit<FeeSlab, 'id'>): Promise<FeeSlab> {
    const userInfo = await getCurrentUser();
    if (userInfo?.profile?.role === 'admin') {
      throw new Error('Admins are not allowed to add fee slabs.');
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(slab) as any;
    const { data, error } = await supabase
      .from('fee_slabs')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<FeeSlab>(data as object);
  },

  async update(id: string, slab: Partial<FeeSlab>): Promise<FeeSlab> {
    const userInfo = await getCurrentUser();
    if (userInfo?.profile?.role === 'admin') {
      throw new Error('Admins are not allowed to update fee slabs.');
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(slab) as any;
    const { data, error } = await supabase
      .from('fee_slabs')
      .update(snakeData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<FeeSlab>(data as object);
  },

  async delete(id: string) {
    const userInfo = await getCurrentUser();
    if (userInfo?.profile?.role === 'admin') {
      throw new Error('Admins are not allowed to delete fee slabs.');
    }
    const { error } = await supabase
      .from('fee_slabs')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};

