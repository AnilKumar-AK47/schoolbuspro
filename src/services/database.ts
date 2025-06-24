import { supabase } from "@/integrations/supabase/client";
import { Student, Route, Bus, Branch, Payment } from "../types";

// Helper function to convert snake_case to camelCase
const toCamelCase = (obj: any): any => {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(toCamelCase);
  }
  
  const result: any = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      result[camelKey] = toCamelCase(obj[key]);
    }
  }
  return result;
};

// Helper function to convert camelCase to snake_case
const toSnakeCase = (obj: any): any => {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(toSnakeCase);
  }
  
  const result: any = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      result[snakeKey] = toSnakeCase(obj[key]);
    }
  }
  return result;
};

// Students
export const studentsService = {
  async getAll(): Promise<Student[]> {
    const { data, error } = await supabase
      .from('students')
      .select('*');
    if (error) throw error;
    // Add empty routeChangeHistory for each student since it's not stored in this table
    return (data || []).map(student => ({
      ...toCamelCase(student),
      routeChangeHistory: [] // Route changes are stored in separate table
    }));
  },

  async create(student: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>) {
    // Remove routeChangeHistory from the data sent to database
    const { routeChangeHistory, ...studentData } = student;
    const snakeData = toSnakeCase(studentData);
    const { data, error } = await supabase
      .from('students')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return {
      ...toCamelCase(data),
      routeChangeHistory: [] // Route changes are stored in separate table
    };
  },

  async update(id: string, student: Partial<Student>) {
    // Remove routeChangeHistory from the data sent to database
    const { routeChangeHistory, ...studentData } = student;
    const snakeData = toSnakeCase(studentData);
    snakeData.updated_at = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('students')
      .update(snakeData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      ...toCamelCase(data),
      routeChangeHistory: [] // Route changes are stored in separate table
    };
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('students')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};

// Routes
export const routesService = {
  async getAll(): Promise<Route[]> {
    const { data, error } = await supabase
      .from('routes')
      .select('*');
    if (error) throw error;
    return (data || []).map(toCamelCase);
  },

  async create(route: Omit<Route, 'id' | 'createdAt' | 'updatedAt'>) {
    const snakeData = toSnakeCase(route);
    const { data, error } = await supabase
      .from('routes')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  async update(id: string, route: Partial<Route>) {
    const snakeData = toSnakeCase(route);
    snakeData.updated_at = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('routes')
      .update(snakeData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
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
    const { data, error } = await supabase
      .from('buses')
      .select('*');
    if (error) throw error;
    return (data || []).map(toCamelCase);
  },

  async create(bus: Omit<Bus, 'id' | 'createdAt' | 'updatedAt'>) {
    const snakeData = toSnakeCase(bus);
    const { data, error } = await supabase
      .from('buses')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  async update(id: string, bus: Partial<Bus>) {
    const snakeData = toSnakeCase(bus);
    snakeData.updated_at = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('buses')
      .update(snakeData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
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
    const { data, error } = await supabase
      .from('branches')
      .select('*');
    if (error) throw error;
    return (data || []).map(toCamelCase);
  },

  async create(branch: Omit<Branch, 'id' | 'createdAt' | 'updatedAt'>) {
    const snakeData = toSnakeCase(branch);
    const { data, error } = await supabase
      .from('branches')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  },

  async update(id: string, branch: Partial<Branch>) {
    const snakeData = toSnakeCase(branch);
    snakeData.updated_at = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('branches')
      .update(snakeData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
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
    const { data, error } = await supabase
      .from('payments')
      .select('*');
    if (error) throw error;
    return (data || []).map(toCamelCase);
  },

  async create(payment: Omit<Payment, 'id' | 'createdAt'>) {
    const snakeData = toSnakeCase(payment);
    const { data, error } = await supabase
      .from('payments')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return toCamelCase(data);
  }
};
