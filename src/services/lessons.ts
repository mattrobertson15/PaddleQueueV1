import { supabase } from '../lib/supabase';
import { Lesson } from '../types';

export async function getLessons(
  startDate: string,
  endDate: string,
  courtId?: string
): Promise<Lesson[]> {
  let query = supabase
    .from('lessons')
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

export async function getLesson(id: string): Promise<Lesson> {
  const { data, error } = await supabase
    .from('lessons')
    .select('*, court:courts(*, location:locations(*))')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

export async function createLesson(
  lesson: Omit<Lesson, 'id' | 'created_at' | 'court'>
): Promise<Lesson> {
  const { data, error } = await supabase
    .from('lessons')
    .insert(lesson)
    .select('*, court:courts(*, location:locations(*))')
    .single();

  if (error) throw error;
  return data;
}

export async function updateLesson(
  id: string,
  lesson: Partial<Lesson>
): Promise<Lesson> {
  const { data, error } = await supabase
    .from('lessons')
    .update(lesson)
    .eq('id', id)
    .select('*, court:courts(*, location:locations(*))')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteLesson(id: string): Promise<void> {
  const { error } = await supabase
    .from('lessons')
    .update({ status: 'cancelled' })
    .eq('id', id);

  if (error) throw error;
}
