import { supabase } from '../lib/supabase';
import { Event, UserProfile } from '../types';
import { generateRecurringDates } from '../utils/recurrence';
import { getFacilityTimezone } from './facilitySettings';

export interface EventRosterMember {
  id: string;
  user_display_name: string;
  signed_up_at: string;
  profile: UserProfile | null;
}

export async function getEvents(
  startDate: string,
  endDate: string
): Promise<Event[]> {
  const { data, error } = await supabase
    .from('events')
    .select(`
      *,
      event_type:event_types(*),
      event_courts(court_id, court:courts(*, location:locations(*))),
      signups:event_signups(*)
    `)
    .gte('start_at', startDate)
    .lte('start_at', endDate)
    .eq('status', 'active')
    .order('start_at');

  if (error) throw error;

  return (data || []).map((event: any) => ({
    ...event,
    courts: event.event_courts?.map((ec: any) => ec.court) || [],
    event_type: event.event_type || undefined,
  }));
}

export async function getEvent(id: string): Promise<Event> {
  const { data, error } = await supabase
    .from('events')
    .select(`
      *,
      event_type:event_types(*),
      event_courts(court_id, court:courts(*, location:locations(*))),
      signups:event_signups(*)
    `)
    .eq('id', id)
    .single();

  if (error) throw error;

  return {
    ...data,
    courts: data.event_courts?.map((ec: any) => ec.court) || [],
    event_type: data.event_type || undefined,
  };
}

export async function createEvent(
  event: Omit<Event, 'id' | 'created_at' | 'courts' | 'signups' | 'event_type'>,
  courtIds: string[]
): Promise<Event> {
  if (event.recurrence_rule) {
    const startDate = new Date(event.start_at);
    const endDate = new Date(event.end_at);
    const duration = endDate.getTime() - startDate.getTime();

    const timezone = await getFacilityTimezone();

    const recurringDates = generateRecurringDates(
      startDate,
      endDate,
      event.recurrence_rule,
      timezone
    );

    const { data: parentEventData, error: parentError } = await supabase
      .from('events')
      .insert(event)
      .select()
      .single();

    if (parentError) throw parentError;

    if (courtIds.length > 0) {
      const parentCourtMappings = courtIds.map(courtId => ({
        event_id: parentEventData.id,
        court_id: courtId,
      }));

      const { error: parentCourtsError } = await supabase
        .from('event_courts')
        .insert(parentCourtMappings);

      if (parentCourtsError) throw parentCourtsError;
    }

    if (recurringDates.length > 1) {
      const childEvents = recurringDates.slice(1).map(date => ({
        ...event,
        start_at: date.toISOString(),
        end_at: new Date(date.getTime() + duration).toISOString(),
        recurrence_rule: null,
        parent_event_id: parentEventData.id,
      }));

      const { data: childEventsData, error: childEventsError } = await supabase
        .from('events')
        .insert(childEvents)
        .select();

      if (childEventsError) throw childEventsError;

      if (courtIds.length > 0 && childEventsData) {
        const allChildCourtMappings = childEventsData.flatMap(childEvent =>
          courtIds.map(courtId => ({
            event_id: childEvent.id,
            court_id: courtId,
          }))
        );

        const { error: childCourtsError } = await supabase
          .from('event_courts')
          .insert(allChildCourtMappings);

        if (childCourtsError) throw childCourtsError;
      }
    }

    return getEvent(parentEventData.id);
  }

  const { data: eventData, error: eventError } = await supabase
    .from('events')
    .insert(event)
    .select()
    .single();

  if (eventError) throw eventError;

  if (courtIds.length > 0) {
    const courtMappings = courtIds.map(courtId => ({
      event_id: eventData.id,
      court_id: courtId,
    }));

    const { error: courtsError } = await supabase
      .from('event_courts')
      .insert(courtMappings);

    if (courtsError) throw courtsError;
  }

  return getEvent(eventData.id);
}

export async function updateEvent(
  id: string,
  event: Partial<Event>,
  courtIds?: string[]
): Promise<Event> {
  const { error: eventError } = await supabase
    .from('events')
    .update(event)
    .eq('id', id);

  if (eventError) throw eventError;

  if (courtIds !== undefined) {
    await supabase
      .from('event_courts')
      .delete()
      .eq('event_id', id);

    if (courtIds.length > 0) {
      const courtMappings = courtIds.map(courtId => ({
        event_id: id,
        court_id: courtId,
      }));

      const { error: courtsError } = await supabase
        .from('event_courts')
        .insert(courtMappings);

      if (courtsError) throw courtsError;
    }
  }

  return getEvent(id);
}

export async function deleteEvent(id: string): Promise<void> {
  const { error } = await supabase
    .from('events')
    .update({ status: 'cancelled' })
    .eq('id', id);

  if (error) throw error;
}

export async function deleteRecurringSeries(parentEventId: string): Promise<void> {
  const { error } = await supabase
    .from('events')
    .update({ status: 'cancelled' })
    .or(`id.eq.${parentEventId},parent_event_id.eq.${parentEventId}`);

  if (error) throw error;
}

export async function getRecurringEvents(): Promise<Event[]> {
  const { data, error } = await supabase
    .from('events')
    .select(`
      *,
      event_type:event_types(*),
      event_courts(court_id, court:courts(*, location:locations(*))),
      signups:event_signups(*)
    `)
    .not('recurrence_rule', 'is', null)
    .eq('status', 'active')
    .order('start_at');

  if (error) throw error;

  return (data || []).map((event: any) => ({
    ...event,
    courts: event.event_courts?.map((ec: any) => ec.court) || [],
    event_type: event.event_type || undefined,
  }));
}

export async function getEventRoster(eventId: string): Promise<EventRosterMember[]> {
  const { data, error } = await supabase
    .from('event_signups')
    .select(`
      id,
      user_display_name,
      signed_up_at,
      user_id
    `)
    .eq('event_id', eventId)
    .order('signed_up_at');

  if (error) throw error;

  const signupsWithProfiles = await Promise.all(
    (data || []).map(async (signup: any) => {
      if (!signup.user_id) {
        return {
          id: signup.id,
          user_display_name: signup.user_display_name,
          signed_up_at: signup.signed_up_at,
          profile: null,
        };
      }

      const { data: profileData } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', signup.user_id)
        .maybeSingle();

      return {
        id: signup.id,
        user_display_name: signup.user_display_name,
        signed_up_at: signup.signed_up_at,
        profile: profileData || null,
      };
    })
  );

  return signupsWithProfiles;
}

export async function searchMembers(searchTerm: string): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .ilike('full_name', `%${searchTerm}%`)
    .order('full_name')
    .limit(10);

  if (error) throw error;
  return data || [];
}

export async function addMemberToEvent(eventId: string, userId: string, userName: string): Promise<void> {
  const { data: existing } = await supabase
    .from('event_signups')
    .select('id')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .maybeSingle();

  if (existing) {
    throw new Error('This member is already signed up for this event');
  }

  const { error } = await supabase
    .from('event_signups')
    .insert({
      event_id: eventId,
      user_id: userId,
      user_display_name: userName,
    });

  if (error) throw error;
}

export async function addGuestToEvent(eventId: string, guestName: string): Promise<void> {
  if (!guestName.trim()) {
    throw new Error('Guest name cannot be empty');
  }

  const { error } = await supabase
    .from('event_signups')
    .insert({
      event_id: eventId,
      user_id: null,
      user_display_name: guestName.trim(),
    });

  if (error) throw error;
}

export async function removeSignupFromEvent(signupId: string): Promise<void> {
  const { error } = await supabase
    .from('event_signups')
    .delete()
    .eq('id', signupId);

  if (error) throw error;
}
