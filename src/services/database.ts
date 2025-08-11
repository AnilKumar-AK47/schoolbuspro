import { supabase } from "@/integrations/supabase/client";
import { Student, Route, Bus, Branch, Payment, FeeSlab, Organization } from "../types";
import { toCamelCaseTyped, toSnakeCaseTyped } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

// Helper function to get current user info with organization context
export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, branch_id, organization_id')
    .eq('id', user.id)
    .single();

  return { user, profile };
};

// Helper function to get user's organization
export const getUserOrganization = async () => {
  const userInfo = await getCurrentUser();
  if (!userInfo?.profile?.organization_id) return null;

  const { data: organization } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', userInfo.profile.organization_id)
    .single();

  return organization ? toCamelCaseTyped<Organization>(organization as object) : null;
};

// Note: organizationsService has been moved to organizationDatabase.ts to avoid duplication
// Import it from there: import { organizationsService } from '@/services/organizationDatabase';

// Students
export const studentsService = {
  async getAll(): Promise<Student[]> {
    const userInfo = await getCurrentUser();

    // Ensure we have organization context
    if (!userInfo?.profile?.organization_id) {
      console.error('No organization context found for user');
      return [];
    }

    // Supabase/PostgREST caps rows per request (commonly 1000). Fetch in batches.
    const pageSize = 1000;
    let offset = 0;
    const allRows: unknown[] = [];

    // Keep fetching until a batch returns fewer than pageSize rows
    // Use a stable order to avoid duplicates/missing rows across pages
    // Prefer ordering by 'id' which is stable and indexed
    // eslint-disable-next-line no-constant-condition
    while (true) {
      let query = supabase
        .from('students')
        .select('*')
        .eq('organization_id', userInfo.profile.organization_id)
        .order('id', { ascending: true })
        .range(offset, offset + pageSize - 1);

      // Additional branch filtering for branch managers within the organization
      if (userInfo.profile.role === 'branch_manager' && userInfo.profile.branch_id) {
        query = query.eq('branch_id', userInfo.profile.branch_id);
      }

      const { data, error } = await query;
      if (error) throw error;

      const batch = data || [];
      allRows.push(...batch);

      if (batch.length < pageSize) break;
      offset += pageSize;
    }

    // Add empty routeChangeHistory for each student since it's not stored in this table
    return allRows.map(student => ({
      ...toCamelCaseTyped<Student>(student as object),
      routeChangeHistory: [] // Route changes are stored in separate table
    }));
  },

  async checkStudentIdExists(studentId: string, branchId: string) {
    const { data, error } = await supabase
      .from('students')
      .select('id')
      .eq('student_id', studentId)
      .eq('branch_id', branchId)
      .maybeSingle();

    if (error) throw error;
    return !!data; // Returns true if a student with this ID exists in this branch
  },

  async generateUniqueStudentId(branchId: string, baseId?: string): Promise<string> {
    // If no base ID provided, generate one based on current year and random number
    if (!baseId) {
      const currentYear = new Date().getFullYear();
      baseId = `STU${currentYear}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
    }

    let studentId = baseId;
    let counter = 1;

    // Keep checking until we find a unique ID
    while (await studentsService.checkStudentIdExists(studentId, branchId)) {
      studentId = `${baseId}_${counter}`;
      counter++;
    }

    return studentId;
  },

  async create(student: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>) {
    const userInfo = await getCurrentUser();

    // Remove routeChangeHistory from the data sent to database
    const { routeChangeHistory, ...studentData } = student;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(studentData) as any;

    // Auto-assign organization_id from current user
    if (userInfo?.profile?.organization_id) {
      snakeData['organization_id'] = userInfo.profile.organization_id;
    } else {
      throw new Error('User must belong to an organization to create students');
    }

    // Auto-assign branch_id for branch managers
    if (userInfo?.profile?.role === 'branch_manager' && userInfo?.profile?.branch_id && !snakeData['branch_id']) {
      snakeData['branch_id'] = userInfo.profile.branch_id;
    }

    // Check if student ID already exists in this branch
    if (snakeData['branch_id'] && snakeData['student_id']) {
      const exists = await studentsService.checkStudentIdExists(snakeData['student_id'], snakeData['branch_id']);
      if (exists) {
        throw new Error(`Student ID "${snakeData['student_id']}" already exists in this branch. Please use a different Student ID.`);
      }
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

    // Organization-based filtering - all users see only their organization's data
    if (userInfo?.profile?.organization_id) {
      query = query.eq('organization_id', userInfo.profile.organization_id);
    }

    // Additional branch filtering for branch managers within the organization
    if (userInfo?.profile?.role === 'branch_manager' && userInfo?.profile?.branch_id) {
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

    // Auto-assign organization_id from current user
    if (userInfo?.profile?.organization_id) {
      snakeData['organization_id'] = userInfo.profile.organization_id;
    } else {
      throw new Error('User must belong to an organization to create routes');
    }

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

    // Organization-based filtering - all users see only their organization's data
    if (userInfo?.profile?.organization_id) {
      query = query.eq('organization_id', userInfo.profile.organization_id);
    }

    // Additional branch filtering for non-admin users within the organization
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

    // Auto-assign organization_id from current user
    if (userInfo?.profile?.organization_id) {
      snakeData['organization_id'] = userInfo.profile.organization_id;
    } else {
      throw new Error('User must belong to an organization to create buses');
    }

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

    // Organization-based filtering - all users see only their organization's data
    if (userInfo?.profile?.organization_id) {
      query = query.eq('organization_id', userInfo.profile.organization_id);
    }

    // Additional branch filtering for branch managers within the organization
    if (userInfo?.profile?.role === 'branch_manager' && userInfo?.profile?.branch_id) {
      query = query.eq('id', userInfo.profile.branch_id);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(branch => toCamelCaseTyped<Branch>(branch as object));
  },

  async create(branch: Omit<Branch, 'id' | 'createdAt' | 'updatedAt'>) {
    const userInfo = await getCurrentUser();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(branch) as any;

    // Auto-assign organization_id from current user
    if (userInfo?.profile?.organization_id) {
      snakeData['organization_id'] = userInfo.profile.organization_id;
    } else {
      throw new Error('User must belong to an organization to create branches');
    }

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

    // Ensure we have organization context
    if (!userInfo?.profile?.organization_id) {
      console.error('No organization context found for user');
      return [];
    }

    // Different query approach based on user role
    let data: Database['public']['Tables']['payments']['Row'][] | null = null;
    let error: { message: string } | null = null;

    // All users including super_admin are restricted to their organization
    if (userInfo.profile.role === 'admin' || userInfo.profile.role === 'super_admin') {
      // Admin and super_admin can see all payments in their organization
      ({ data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('organization_id', userInfo.profile.organization_id));
    }
    else if (userInfo.profile.branch_id) {
      // Branch manager or other role with branch_id - see payments for students in their branch
      ({ data, error } = await supabase
        .from('payments')
        .select(`
          *,
          students!inner(branch_id, organization_id)
        `)
        .eq('organization_id', userInfo.profile.organization_id)
        .eq('students.branch_id', userInfo.profile.branch_id));
    }
    else {
      // Parent/student or other role without branch_id - see only their own payments
      ({ data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('organization_id', userInfo.profile.organization_id));
    }

    if (error) throw error;

    // Clean up the data structure - remove the nested students object if it exists
    return (data || []).map((payment: Database['public']['Tables']['payments']['Row'] & { students?: { branch_id: string | null; organization_id: string } }) => {
      const { students, ...cleanPayment } = payment;
      return toCamelCaseTyped<Payment>(cleanPayment as object);
    });
  },

  async searchByReceiptNumber(receiptNumber: string): Promise<Payment[]> {
    const userInfo = await getCurrentUser();

    // Ensure we have organization context
    if (!userInfo?.profile?.organization_id) {
      console.error('No organization context found for user');
      return [];
    }

    // Different query approach based on user role
    let data: Database['public']['Tables']['payments']['Row'][] | null = null;
    let error: { message: string } | null = null;

    // All users including super_admin are restricted to their organization
    if (userInfo.profile.role === 'admin' || userInfo.profile.role === 'super_admin') {
      // Admin and super_admin can search all payments in their organization
      ({ data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('organization_id', userInfo.profile.organization_id)
        .or(`receipt_number.ilike.%${receiptNumber}%,transaction_id.ilike.%${receiptNumber}%`));
    }
    else if (userInfo.profile.branch_id) {
      // Branch manager or other role with branch_id - search payments for students in their branch
      ({ data, error } = await supabase
        .from('payments')
        .select(`
          *,
          students!inner(branch_id, organization_id)
        `)
        .eq('organization_id', userInfo.profile.organization_id)
        .eq('students.branch_id', userInfo.profile.branch_id)
        .or(`receipt_number.ilike.%${receiptNumber}%,transaction_id.ilike.%${receiptNumber}%`));
    }
    else {
      // Parent/student or other role without branch_id - search only their own payments
      ({ data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('organization_id', userInfo.profile.organization_id)
        .or(`receipt_number.ilike.%${receiptNumber}%,transaction_id.ilike.%${receiptNumber}%`));
    }

    if (error) throw error;

    // Clean up the data structure - remove the nested students object if it exists
    return (data || []).map((payment: Database['public']['Tables']['payments']['Row'] & { students?: { branch_id: string | null; organization_id: string } }) => {
      const { students, ...cleanPayment } = payment;
      return toCamelCaseTyped<Payment>(cleanPayment as object);
    });
  },

  async create(payment: Omit<Payment, 'id' | 'createdAt'>) {
    const userInfo = await getCurrentUser();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(payment) as any;

    // Auto-assign organization_id from current user
    if (userInfo?.profile?.organization_id) {
      snakeData['organization_id'] = userInfo.profile.organization_id;
    } else {
      throw new Error('User must belong to an organization to create payments');
    }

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
    const userInfo = await getCurrentUser();

    let query = supabase.from('fee_slabs').select('*');

    // Organization-based filtering - all users see only their organization's data
    if (userInfo?.profile?.organization_id) {
      query = query.eq('organization_id', userInfo.profile.organization_id);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(slab => toCamelCaseTyped<FeeSlab>(slab as object));
  },

  async getByClass(className: string): Promise<FeeSlab[]> {
    const userInfo = await getCurrentUser();

    let query = supabase.from('fee_slabs').select('*');

    // Organization-based filtering - all users see only their organization's data
    if (userInfo?.profile?.organization_id) {
      query = query.eq('organization_id', userInfo.profile.organization_id);
    }

    const { data, error } = await query;
    if (error) throw error;

    const allSlabs = (data || []).map(slab => toCamelCaseTyped<FeeSlab>(slab as object));

    // Filter slabs that apply to the given class
    return allSlabs.filter(slab =>
      !slab.class || // If class is null, applies to all classes
      slab.class.includes(className)
    );
  },

  async create(slab: Omit<FeeSlab, 'id'>): Promise<FeeSlab> {
    const userInfo = await getCurrentUser();
    if (userInfo?.profile?.role === 'admin') {
      throw new Error('Admins are not allowed to add fee slabs.');
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(slab) as any;

    // Auto-assign organization_id from current user
    if (userInfo?.profile?.organization_id) {
      snakeData['organization_id'] = userInfo.profile.organization_id;
    } else {
      throw new Error('User must belong to an organization to create fee slabs');
    }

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

