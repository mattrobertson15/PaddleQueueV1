import { supabase } from '../lib/supabase';
import { Reservation } from '../types';

export async function getReservations(
  startDate: string,
  endDate: string,
  courtId?: string
): Promise<Reservation[]> {
  let query = supabase
    .from('reservations')
    .select('*, court:courts(*, location:locations(*))')
    .gte('start_at', startDate)
    .lte('start_at', endDate)
    .eq('status', 'active');

  if (courtId) {
    query = query.eq('court_id', courtId);
  }

  const { data, error } = await query.order('start_at');

  if (error) throw error;
  return data || [];
}

export async function getReservation(id: string): Promise<Reservation> {
  const { data, error } = await supabase
    .from('reservations')
    .select('*, court:courts(*, location:locations(*))')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('Reservation not found');
  return data;
}

export async function createReservation(reservation: Omit<Reservation, 'id' | 'created_at' | 'court'>): Promise<Reservation> {
  const { data, error } = await supabase
    .from('reservations')
    .insert([reservation])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateReservation(
  id: string,
  reservation: Partial<Omit<Reservation, 'id' | 'created_at' | 'court'>>
): Promise<Reservation> {
  const { data, error } = await supabase
    .from('reservations')
    .update(reservation)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteReservation(id: string): Promise<void> {
  const { error } = await supabase
    .from('reservations')
    .update({ status: 'cancelled' })
    .eq('id', id);

  if (error) throw error;
}

export async function cancelReservation(id: string): Promise<void> {
  const { error } = await supabase
    .from('reservations')
    .update({ status: 'cancelled' })
    .eq('id', id);

  if (error) throw error;
}
