import { supabase } from '../lib/supabase';
import { Coach, CoachAvailability } from '../types';

export async function getCoaches(): Promise<Coach[]> {
  const { data, error } = await supabase
    .from('coaches')
    .select('*')
    .eq('status', 'active')
    .order('name');

  if (error) throw error;
  return data || [];
}

export async function getCoach(id: string): Promise<Coach> {
  const { data, error } = await supabase
    .from('coaches')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('Coach not found');
  return data;
}

export async function createCoach(
  name: string,
  availabilityHours: CoachAvailability[]
): Promise<Coach> {
  const { data, error } = await supabase
    .from('coaches')
    .insert({
      name,
      availability_hours: availabilityHours,
      status: 'active',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCoach(
  id: string,
  name: string,
  availabilityHours: CoachAvailability[]
): Promise<Coach> {
  const { data, error } = await supabase
    .from('coaches')
    .update({
      name,
      availability_hours: availabilityHours,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCoach(id: string): Promise<void> {
  const { error } = await supabase
    .from('coaches')
    .update({
      status: 'inactive',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) throw error;
}

export function isCoachAvailable(
  coach: Coach,
  dateTime: Date
): boolean {
  const dayOfWeek = dateTime.getDay();
  const timeStr = dateTime.toTimeString().slice(0, 5);

  const dayAvailability = coach.availability_hours.find(
    (av) => av.day === dayOfWeek
  );

  if (!dayAvailability || !dayAvailability.available) {
    return false;
  }

  return timeStr >= dayAvailability.startTime && timeStr <= dayAvailability.endTime;
}
