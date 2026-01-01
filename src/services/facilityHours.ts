import { supabase } from '../lib/supabase';
import { FacilityHours, EffectiveHours } from '../types';
import { format } from 'date-fns';

export async function getStandardHours(): Promise<FacilityHours[]> {
  const { data, error } = await supabase
    .from('facility_hours')
    .select('*')
    .is('specific_date', null)
    .order('day_of_week', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function getOneTimeOverrides(): Promise<FacilityHours[]> {
  const { data, error } = await supabase
    .from('facility_hours')
    .select('*')
    .not('specific_date', 'is', null)
    .order('specific_date', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function getEffectiveHours(date: Date): Promise<EffectiveHours> {
  const dateStr = format(date, 'yyyy-MM-dd');
  const dayOfWeek = date.getDay();

  const { data: oneTimeOverride } = await supabase
    .from('facility_hours')
    .select('*')
    .eq('specific_date', dateStr)
    .maybeSingle();

  if (oneTimeOverride) {
    return {
      openTime: oneTimeOverride.open_time || '06:00:00',
      closeTime: oneTimeOverride.close_time || '20:00:00',
      isClosed: oneTimeOverride.is_closed
    };
  }

  const { data: standardHours } = await supabase
    .from('facility_hours')
    .select('*')
    .eq('day_of_week', dayOfWeek)
    .maybeSingle();

  if (standardHours) {
    return {
      openTime: standardHours.open_time || '06:00:00',
      closeTime: standardHours.close_time || '20:00:00',
      isClosed: standardHours.is_closed
    };
  }

  return {
    openTime: '06:00:00',
    closeTime: '20:00:00',
    isClosed: false
  };
}

export async function updateStandardHours(dayOfWeek: number, openTime: string, closeTime: string, isClosed: boolean): Promise<void> {
  const { error } = await supabase
    .from('facility_hours')
    .upsert({
      day_of_week: dayOfWeek,
      specific_date: null,
      open_time: isClosed ? null : openTime,
      close_time: isClosed ? null : closeTime,
      is_closed: isClosed,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'day_of_week'
    });

  if (error) throw error;
}

export async function createOneTimeOverride(specificDate: string, openTime: string, closeTime: string, isClosed: boolean): Promise<void> {
  const { error } = await supabase
    .from('facility_hours')
    .insert({
      day_of_week: null,
      specific_date: specificDate,
      open_time: isClosed ? null : openTime,
      close_time: isClosed ? null : closeTime,
      is_closed: isClosed
    });

  if (error) throw error;
}

export async function updateOneTimeOverride(id: string, openTime: string, closeTime: string, isClosed: boolean): Promise<void> {
  const { error } = await supabase
    .from('facility_hours')
    .update({
      open_time: isClosed ? null : openTime,
      close_time: isClosed ? null : closeTime,
      is_closed: isClosed,
      updated_at: new Date().toISOString()
    })
    .eq('id', id);

  if (error) throw error;
}

export async function deleteOneTimeOverride(id: string): Promise<void> {
  const { error } = await supabase
    .from('facility_hours')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export function getHoursRange(openTime: string, closeTime: string): number[] {
  const openHour = parseInt(openTime.split(':')[0]);
  const closeHour = parseInt(closeTime.split(':')[0]);

  const hours: number[] = [];
  for (let hour = openHour; hour <= closeHour; hour++) {
    hours.push(hour);
  }

  return hours;
}
