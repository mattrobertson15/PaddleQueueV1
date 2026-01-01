import { supabase } from '../lib/supabase';
import { Reservation, Event, BookingPayment } from '../types';

export async function getUserReservations(userId: string): Promise<Reservation[]> {
  const { data, error } = await supabase
    .from('reservations')
    .select(`
      *,
      court:courts(
        id,
        name,
        indoor_outdoor,
        location:locations(id, name)
      )
    `)
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('start_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function getUserEventSignups(userId: string): Promise<Event[]> {
  const { data, error } = await supabase
    .from('event_signups')
    .select(`
      event_id,
      events(
        *,
        event_type:event_types(*),
        courts:event_courts(court:courts(*))
      )
    `)
    .eq('user_id', userId);

  if (error) throw error;

  return (data || [])
    .filter(signup => signup.events)
    .map(signup => {
      const event = signup.events as any;
      return {
        ...event,
        courts: event.courts?.map((ec: any) => ec.court) || [],
      };
    });
}

export async function createUserReservation(
  userId: string,
  courtId: string,
  startAt: string,
  endAt: string,
  options?: {
    userDisplayName?: string;
    numberOfPlayers?: number;
    notes?: string;
    price?: number;
    currency?: string;
    paymentType?: string;
  }
): Promise<Reservation> {
  const { data, error } = await supabase
    .from('reservations')
    .insert({
      user_id: userId,
      court_id: courtId,
      user_display_name: options?.userDisplayName || 'User',
      start_at: startAt,
      end_at: endAt,
      number_of_players: options?.numberOfPlayers || 4,
      notes: options?.notes,
      price: options?.price || 0,
      currency: options?.currency || 'USD',
      payment_type: options?.paymentType || 'pending',
      status: 'active',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function signUpForEvent(
  userId: string,
  eventId: string,
  userDisplayName: string
) {
  const { data: event } = await supabase
    .from('events')
    .select('capacity, signups:event_signups(count)')
    .eq('id', eventId)
    .single();

  if (!event) throw new Error('Event not found');

  const currentSignups = (event.signups as any)[0]?.count || 0;
  if (currentSignups >= event.capacity) {
    throw new Error('Event is full');
  }

  const { error } = await supabase
    .from('event_signups')
    .insert({
      event_id: eventId,
      user_id: userId,
      user_display_name: userDisplayName,
    });

  if (error) {
    if (error.code === '23505') {
      throw new Error('Already signed up for this event');
    }
    throw error;
  }
}

export async function cancelEventSignup(userId: string, eventId: string) {
  const { error } = await supabase
    .from('event_signups')
    .delete()
    .eq('user_id', userId)
    .eq('event_id', eventId);

  if (error) throw error;
}

export async function getUserPaymentHistory(userId: string): Promise<BookingPayment[]> {
  const { data, error } = await supabase
    .from('booking_payments')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}
