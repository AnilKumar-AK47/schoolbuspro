import { supabase } from '../integrations/supabase/client';
import { FeeSlab } from '../integrations/supabase/types';

export async function getFeeSlabs(): Promise<FeeSlab[]> {
  const { data, error } = await supabase
    .from('fee_slabs')
    .select('*')
    .order('min_distance', { ascending: true });
  if (error) throw error;
  return data as FeeSlab[];
}

export async function updateFeeSlab(id: string, annual_fee: number, min_distance: number, max_distance: number, class_array?: string[] | null) {
  const updateData: any = { annual_fee, min_distance, max_distance };
  if (class_array !== undefined) {
    updateData.class = class_array;
  }

  const { data, error } = await supabase
    .from('fee_slabs')
    .update(updateData)
    .eq('id', id)
    .select();
  if (error) throw error;
  return data;
}

export async function getAnnualFeeForDistance(distance: number): Promise<number | null> {
  const slabs = await getFeeSlabs();
  const slab = slabs.find(s => distance >= s.min_distance && distance < s.max_distance);
  return slab ? slab.annual_fee : null;
}

export async function addFeeSlab(slab: Omit<FeeSlab, 'id'>) {
  const { data, error } = await supabase
    .from('fee_slabs')
    .insert([slab])
    .select();
  if (error) throw error;
  return data;
}

export async function deleteFeeSlab(id: string) {
  const { error } = await supabase
    .from('fee_slabs')
    .delete()
    .eq('id', id);
  if (error) throw error;
  return true;
} 