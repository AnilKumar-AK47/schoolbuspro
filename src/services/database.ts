
import { supabase } from "@/integrations/supabase/client";
import { Student, Route, Bus, Branch, Payment } from "../types";

// Students
export const studentsService = {
  async getAll() {
    const { data, error } = await supabase
      .from('students')
      .select('*');
    if (error) throw error;
    return data || [];
  },

  async create(student: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>) {
    const { data, error } = await supabase
      .from('students')
      .insert([{
        full_name: student.fullName,
        student_id: student.studentId,
        email: student.email,
        phone: student.phone,
        address: student.address,
        emergency_contact: student.emergencyContact,
        assigned_route_id: student.assignedRouteId,
        route_fee: student.routeFee,
        total_paid: student.totalPaid,
        pending_balance: student.pendingBalance,
        status: student.status
      }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, student: Partial<Student>) {
    const { data, error } = await supabase
      .from('students')
      .update({
        full_name: student.fullName,
        student_id: student.studentId,
        email: student.email,
        phone: student.phone,
        address: student.address,
        emergency_contact: student.emergencyContact,
        assigned_route_id: student.assignedRouteId,
        route_fee: student.routeFee,
        total_paid: student.totalPaid,
        pending_balance: student.pendingBalance,
        status: student.status,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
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
  async getAll() {
    const { data, error } = await supabase
      .from('routes')
      .select('*');
    if (error) throw error;
    return data || [];
  },

  async create(route: Omit<Route, 'id' | 'createdAt' | 'updatedAt'>) {
    const { data, error } = await supabase
      .from('routes')
      .insert([{
        name: route.name,
        route_id: route.routeId,
        start_point: route.startPoint,
        end_point: route.endPoint,
        monthly_fee: route.monthlyFee,
        distance: route.distance,
        intermediate_stops: route.intermediateStops,
        status: route.status
      }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, route: Partial<Route>) {
    const { data, error } = await supabase
      .from('routes')
      .update({
        name: route.name,
        route_id: route.routeId,
        start_point: route.startPoint,
        end_point: route.endPoint,
        monthly_fee: route.monthlyFee,
        distance: route.distance,
        intermediate_stops: route.intermediateStops,
        status: route.status,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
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
  async getAll() {
    const { data, error } = await supabase
      .from('buses')
      .select('*');
    if (error) throw error;
    return data || [];
  },

  async create(bus: Omit<Bus, 'id' | 'createdAt' | 'updatedAt'>) {
    const { data, error } = await supabase
      .from('buses')
      .insert([{
        bus_id: bus.busId,
        driver_name: bus.driverName,
        driver_phone: bus.driverPhone,
        capacity: bus.capacity,
        assigned_routes: bus.assignedRoutes,
        branch_id: bus.branchId,
        maintenance_status: bus.maintenanceStatus,
        last_maintenance: bus.lastMaintenance,
        next_maintenance: bus.nextMaintenance,
        status: bus.status
      }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, bus: Partial<Bus>) {
    const { data, error } = await supabase
      .from('buses')
      .update({
        bus_id: bus.busId,
        driver_name: bus.driverName,
        driver_phone: bus.driverPhone,
        capacity: bus.capacity,
        assigned_routes: bus.assignedRoutes,
        branch_id: bus.branchId,
        maintenance_status: bus.maintenanceStatus,
        last_maintenance: bus.lastMaintenance,
        next_maintenance: bus.nextMaintenance,
        status: bus.status,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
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
  async getAll() {
    const { data, error } = await supabase
      .from('branches')
      .select('*');
    if (error) throw error;
    return data || [];
  },

  async create(branch: Omit<Branch, 'id' | 'createdAt' | 'updatedAt'>) {
    const { data, error } = await supabase
      .from('branches')
      .insert([{
        name: branch.name,
        branch_id: branch.branchId,
        address: branch.address,
        contact_person: branch.contactPerson,
        contact_phone: branch.contactPhone,
        contact_email: branch.contactEmail,
        city: branch.city,
        state: branch.state,
        pincode: branch.pincode,
        status: branch.status
      }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, branch: Partial<Branch>) {
    const { data, error } = await supabase
      .from('branches')
      .update({
        name: branch.name,
        branch_id: branch.branchId,
        address: branch.address,
        contact_person: branch.contactPerson,
        contact_phone: branch.contactPhone,
        contact_email: branch.contactEmail,
        city: branch.city,
        state: branch.state,
        pincode: branch.pincode,
        status: branch.status,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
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
  async getAll() {
    const { data, error } = await supabase
      .from('payments')
      .select('*');
    if (error) throw error;
    return data || [];
  },

  async create(payment: Omit<Payment, 'id' | 'createdAt'>) {
    const { data, error } = await supabase
      .from('payments')
      .insert([{
        transaction_id: payment.transactionId,
        student_id: payment.studentId,
        student_name: payment.studentName,
        amount: payment.amount,
        payment_date: payment.paymentDate,
        payment_method: payment.paymentMethod,
        route_id: payment.routeId,
        route_fee: payment.routeFee,
        status: payment.status,
        description: payment.description
      }])
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};
