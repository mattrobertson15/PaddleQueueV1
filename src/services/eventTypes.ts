import { supabase } from '../lib/supabase';
import { EventType } from '../types';

export async function getEventTypes(): Promise<EventType[]> {
  const { data, error } = await supabase
    .from('event_types')
    .select('*')
    .order('name');

  if (error) throw error;
  return data || [];
}

export async function createEventType(eventType: Omit<EventType, 'id' | 'created_at'>): Promise<EventType> {
  const { data, error } = await supabase
    .from('event_types')
    .insert(eventType)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateEventType(id: string, eventType: Partial<EventType>): Promise<EventType> {
  const { data, error } = await supabase
    .from('event_types')
    .update(eventType)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteEventType(id: string): Promise<void> {
  const { error } = await supabase
    .from('event_types')
    .delete()
    .eq('id', id);

  if (error) throw error;
}
