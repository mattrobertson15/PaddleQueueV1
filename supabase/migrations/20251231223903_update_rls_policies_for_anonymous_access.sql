/*
  # Update RLS Policies for Anonymous Access (v1 Staff Dashboard)
  
  This migration updates Row Level Security policies to allow anonymous users
  to perform all operations. This is required for v1 of the staff dashboard
  which does not have authentication implemented yet.
  
  ## Changes
  
  1. **Anonymous Write Access**
     - Drop existing authenticated-only policies
     - Create new policies allowing anonymous (anon) role to insert, update, and delete
     
  2. **Tables Updated**
     - locations: Allow anon insert/update/delete
     - courts: Allow anon insert/update/delete
     - event_types: Allow anon insert/update/delete
     - reservations: Allow anon insert/update/delete
     - events: Allow anon insert/update/delete
     - event_courts: Allow anon insert/delete
     - event_signups: Allow anon insert/delete
     - lessons: Allow anon insert/update/delete
     
  3. **Important Notes**
     - This is a temporary solution for v1 without authentication
     - When authentication is added, these policies should be restricted
     - Consider using service role key for staff operations in production
*/

-- Drop existing authenticated-only policies and recreate with anon access

-- Locations policies
DROP POLICY IF EXISTS "Authenticated users can insert locations" ON locations;
DROP POLICY IF EXISTS "Authenticated users can update locations" ON locations;
DROP POLICY IF EXISTS "Authenticated users can delete locations" ON locations;

CREATE POLICY "Anyone can insert locations"
  ON locations FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update locations"
  ON locations FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete locations"
  ON locations FOR DELETE
  USING (true);

-- Courts policies
DROP POLICY IF EXISTS "Authenticated users can insert courts" ON courts;
DROP POLICY IF EXISTS "Authenticated users can update courts" ON courts;
DROP POLICY IF EXISTS "Authenticated users can delete courts" ON courts;

CREATE POLICY "Anyone can insert courts"
  ON courts FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update courts"
  ON courts FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete courts"
  ON courts FOR DELETE
  USING (true);

-- Event types policies
DROP POLICY IF EXISTS "Authenticated users can insert event types" ON event_types;
DROP POLICY IF EXISTS "Authenticated users can update event types" ON event_types;
DROP POLICY IF EXISTS "Authenticated users can delete event types" ON event_types;

CREATE POLICY "Anyone can insert event types"
  ON event_types FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update event types"
  ON event_types FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete event types"
  ON event_types FOR DELETE
  USING (true);

-- Reservations policies
DROP POLICY IF EXISTS "Authenticated users can insert reservations" ON reservations;
DROP POLICY IF EXISTS "Authenticated users can update reservations" ON reservations;
DROP POLICY IF EXISTS "Authenticated users can delete reservations" ON reservations;

CREATE POLICY "Anyone can insert reservations"
  ON reservations FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update reservations"
  ON reservations FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete reservations"
  ON reservations FOR DELETE
  USING (true);

-- Events policies
DROP POLICY IF EXISTS "Authenticated users can insert events" ON events;
DROP POLICY IF EXISTS "Authenticated users can update events" ON events;
DROP POLICY IF EXISTS "Authenticated users can delete events" ON events;

CREATE POLICY "Anyone can insert events"
  ON events FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update events"
  ON events FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete events"
  ON events FOR DELETE
  USING (true);

-- Event courts policies
DROP POLICY IF EXISTS "Authenticated users can insert event courts" ON event_courts;
DROP POLICY IF EXISTS "Authenticated users can delete event courts" ON event_courts;

CREATE POLICY "Anyone can insert event courts"
  ON event_courts FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can delete event courts"
  ON event_courts FOR DELETE
  USING (true);

-- Event signups policies
DROP POLICY IF EXISTS "Authenticated users can insert event signups" ON event_signups;
DROP POLICY IF EXISTS "Authenticated users can delete event signups" ON event_signups;

CREATE POLICY "Anyone can insert event signups"
  ON event_signups FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can delete event signups"
  ON event_signups FOR DELETE
  USING (true);

-- Lessons policies
DROP POLICY IF EXISTS "Authenticated users can insert lessons" ON lessons;
DROP POLICY IF EXISTS "Authenticated users can update lessons" ON lessons;
DROP POLICY IF EXISTS "Authenticated users can delete lessons" ON lessons;

CREATE POLICY "Anyone can insert lessons"
  ON lessons FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update lessons"
  ON lessons FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete lessons"
  ON lessons FOR DELETE
  USING (true);
