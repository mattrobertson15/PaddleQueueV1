import { supabase } from '../lib/supabase';

export async function getFacilityTimezone(): Promise<string> {
  const { data, error } = await supabase
    .from('facility_settings')
    .select('timezone')
    .maybeSingle();

  if (error) {
    console.error('Error fetching facility timezone:', error);
    return 'America/New_York';
  }

  return data?.timezone || 'America/New_York';
}

export async function updateFacilityTimezone(timezone: string): Promise<void> {
  const { data: settings } = await supabase
    .from('facility_settings')
    .select('id')
    .maybeSingle();

  if (!settings) {
    throw new Error('Facility settings not found');
  }

  const { error } = await supabase
    .from('facility_settings')
    .update({
      timezone,
      updated_at: new Date().toISOString()
    })
    .eq('id', settings.id);

  if (error) {
    throw error;
  }
}
