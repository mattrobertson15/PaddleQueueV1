import { supabase } from '../lib/supabase';
import { Location } from '../types';

export async function getLocations(): Promise<Location[]> {
  const { data, error } = await supabase
    .from('locations')
    .select('*')
    .order('name');

  if (error) throw error;
  return data || [];
}
