import { supabase } from "@/integrations/supabase/client";
import { Organization } from "../types";
import { toCamelCaseTyped, toSnakeCaseTyped } from "@/lib/utils";
import { getCurrentUser } from "./database";

// Organizations service - separate file for organization management
export const organizationsService = {
  async getAll(): Promise<Organization[]> {
    const userInfo = await getCurrentUser();
    
    let query = supabase.from('organizations').select('*');
    
    // Only super_admin can see all organizations
    if (userInfo?.profile?.role !== 'super_admin') {
      query = query.eq('id', userInfo?.profile?.organization_id);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(org => toCamelCaseTyped<Organization>(org as object));
  },

  async getById(id: string): Promise<Organization | null> {
    const userInfo = await getCurrentUser();
    
    // Users can only access their own organization unless they're super_admin
    if (userInfo?.profile?.role !== 'super_admin' && userInfo?.profile?.organization_id !== id) {
      throw new Error('Access denied: Cannot access other organizations');
    }
    
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', id)
      .single();
      
    if (error) throw error;
    return data ? toCamelCaseTyped<Organization>(data as object) : null;
  },

  async create(organization: Omit<Organization, 'id' | 'createdAt' | 'updatedAt'>) {
    const userInfo = await getCurrentUser();
    if (userInfo?.profile?.role !== 'super_admin') {
      throw new Error('Only super admins can create organizations');
    }
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(organization) as any;
    const { data, error } = await supabase
      .from('organizations')
      .insert([snakeData])
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<Organization>(data as object);
  },

  async update(id: string, organization: Partial<Organization>) {
    const userInfo = await getCurrentUser();
    
    // Super admins can update any organization, others can only update their own
    if (userInfo?.profile?.role !== 'super_admin' && userInfo?.profile?.organization_id !== id) {
      throw new Error('Access denied: Cannot update other organizations');
    }
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const snakeData = toSnakeCaseTyped(organization) as any;
    snakeData['updated_at'] = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('organizations')
      .update(snakeData)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamelCaseTyped<Organization>(data as object);
  },

  async delete(id: string) {
    const userInfo = await getCurrentUser();
    if (userInfo?.profile?.role !== 'super_admin') {
      throw new Error('Only super admins can delete organizations');
    }
    
    // Check if organization has any users
    const { data: users, error: usersError } = await supabase
      .from('profiles')
      .select('id')
      .eq('organization_id', id);
      
    if (usersError) throw usersError;
    
    if (users && users.length > 0) {
      throw new Error(`Cannot delete organization: ${users.length} users are still associated with it`);
    }
    
    const { error } = await supabase
      .from('organizations')
      .delete()
      .eq('id', id);
    if (error) throw error;
    return true;
  },

  async switchOrganization(organizationId: string) {
    const userInfo = await getCurrentUser();
    if (userInfo?.profile?.role !== 'super_admin') {
      throw new Error('Only super admins can switch organizations');
    }

    // Verify the organization exists
    const { data: org, error } = await supabase
      .from('organizations')
      .select('id, name')
      .eq('id', organizationId)
      .single();

    if (error || !org) {
      throw new Error('Organization not found');
    }

    // Update user's organization_id
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ organization_id: organizationId })
      .eq('id', userInfo.user.id);

    if (updateError) throw updateError;

    // Force refresh the auth session to ensure the updated profile is used
    await supabase.auth.refreshSession();

    return org;
  }
};
