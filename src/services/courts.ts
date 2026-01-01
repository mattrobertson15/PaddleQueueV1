import { supabase } from '../lib/supabase';
import { Court } from '../types';

export async function getCourts(locationId?: string): Promise<Court[]> {
  let query = supabase
    .from('courts')
    .select('*, location:locations(*)');

  if (locationId) {
    query = query.eq('location_id', locationId);
  }

  const { data, error } = await query.order('name');

  if (error) throw error;
  return data || [];
}

export async function createCourt(
  locationId: string,
  name: string,
  indoorOutdoor: 'Indoor' | 'Outdoor'
): Promise<Court> {
  const { data, error } = await supabase
    .from('courts')
    .insert({
      location_id: locationId,
      name,
      indoor_outdoor: indoorOutdoor,
    })
    .select('*, location:locations(*)')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCourt(courtId: string): Promise<void> {
  const { error } = await supabase
    .from('courts')
    .delete()
    .eq('id', courtId);

  if (error) throw error;
}
