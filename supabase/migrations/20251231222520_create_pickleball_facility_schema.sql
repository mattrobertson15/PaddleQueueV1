/*
  # Pickleball Facility Management Schema

  1. New Tables
    - `locations`
      - `id` (uuid, primary key)
      - `name` (text) - Location name
      - `created_at` (timestamptz)
      
    - `courts`
      - `id` (uuid, primary key)
      - `location_id` (uuid, foreign key)
      - `name` (text) - Court name/number
      - `created_at` (timestamptz)
      
    - `event_types`
      - `id` (uuid, primary key)
      - `name` (text) - Type name (e.g., "Open Play", "Tournament")
      - `default_duration_mins` (integer)
      - `default_capacity` (integer)
      - `default_price` (numeric)
      - `default_member_price` (numeric, nullable)
      - `currency` (text) - Currency code
      - `description` (text, nullable)
      - `created_at` (timestamptz)
      
    - `reservations`
      - `id` (uuid, primary key)
      - `court_id` (uuid, foreign key)
      - `user_display_name` (text) - Name of member who reserved
      - `start_at` (timestamptz) - Start time
      - `end_at` (timestamptz) - End time
      - `status` (text) - Status: 'active', 'cancelled'
      - `created_at` (timestamptz)
      
    - `events`
      - `id` (uuid, primary key)
      - `type_id` (uuid, foreign key, nullable)
      - `title` (text)
      - `description` (text, nullable)
      - `start_at` (timestamptz)
      - `end_at` (timestamptz)
      - `capacity` (integer) - Max players
      - `price` (numeric, nullable)
      - `member_price` (numeric, nullable)
      - `currency` (text)
      - `is_free` (boolean) - Whether event is free
      - `recurrence_rule` (jsonb, nullable) - RRULE-style recurrence
      - `parent_event_id` (uuid, nullable) - For recurring event instances
      - `status` (text) - Status: 'active', 'cancelled'
      - `created_at` (timestamptz)
      
    - `event_courts`
      - `id` (uuid, primary key)
      - `event_id` (uuid, foreign key)
      - `court_id` (uuid, foreign key)
      - `created_at` (timestamptz)
      
    - `event_signups`
      - `id` (uuid, primary key)
      - `event_id` (uuid, foreign key)
      - `user_display_name` (text)
      - `signed_up_at` (timestamptz)
      
    - `lessons`
      - `id` (uuid, primary key)
      - `title` (text)
      - `coach_name` (text)
      - `court_id` (uuid, foreign key)
      - `start_at` (timestamptz)
      - `end_at` (timestamptz)
      - `price` (numeric)
      - `currency` (text)
      - `status` (text) - Status: 'active', 'cancelled'
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users (staff) to manage all data
    - Public read access for reservations and events (for member apps)
*/

-- Create locations table
CREATE TABLE IF NOT EXISTS locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create courts table
CREATE TABLE IF NOT EXISTS courts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id uuid REFERENCES locations(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create event_types table
CREATE TABLE IF NOT EXISTS event_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  default_duration_mins integer DEFAULT 60,
  default_capacity integer DEFAULT 4,
  default_price numeric DEFAULT 0,
  default_member_price numeric,
  currency text DEFAULT 'USD',
  description text,
  created_at timestamptz DEFAULT now()
);

-- Create reservations table
CREATE TABLE IF NOT EXISTS reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  court_id uuid REFERENCES courts(id) ON DELETE CASCADE NOT NULL,
  user_display_name text NOT NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);

-- Create events table
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type_id uuid REFERENCES event_types(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  capacity integer DEFAULT 4,
  price numeric DEFAULT 0,
  member_price numeric,
  currency text DEFAULT 'USD',
  is_free boolean DEFAULT false,
  recurrence_rule jsonb,
  parent_event_id uuid REFERENCES events(id) ON DELETE CASCADE,
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);

-- Create event_courts junction table
CREATE TABLE IF NOT EXISTS event_courts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  court_id uuid REFERENCES courts(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(event_id, court_id)
);

-- Create event_signups table
CREATE TABLE IF NOT EXISTS event_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  user_display_name text NOT NULL,
  signed_up_at timestamptz DEFAULT now()
);

-- Create lessons table
CREATE TABLE IF NOT EXISTS lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  coach_name text NOT NULL,
  court_id uuid REFERENCES courts(id) ON DELETE CASCADE NOT NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  price numeric DEFAULT 0,
  currency text DEFAULT 'USD',
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE courts ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_courts ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_signups ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;

-- Policies for locations (public read, staff write)
CREATE POLICY "Anyone can view locations"
  ON locations FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert locations"
  ON locations FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update locations"
  ON locations FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete locations"
  ON locations FOR DELETE
  TO authenticated
  USING (true);

-- Policies for courts (public read, staff write)
CREATE POLICY "Anyone can view courts"
  ON courts FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert courts"
  ON courts FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update courts"
  ON courts FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete courts"
  ON courts FOR DELETE
  TO authenticated
  USING (true);

-- Policies for event_types (public read, staff write)
CREATE POLICY "Anyone can view event types"
  ON event_types FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert event types"
  ON event_types FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update event types"
  ON event_types FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete event types"
  ON event_types FOR DELETE
  TO authenticated
  USING (true);

-- Policies for reservations (public read for members, staff write)
CREATE POLICY "Anyone can view reservations"
  ON reservations FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert reservations"
  ON reservations FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update reservations"
  ON reservations FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete reservations"
  ON reservations FOR DELETE
  TO authenticated
  USING (true);

-- Policies for events (public read, staff write)
CREATE POLICY "Anyone can view events"
  ON events FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update events"
  ON events FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete events"
  ON events FOR DELETE
  TO authenticated
  USING (true);

-- Policies for event_courts (public read, staff write)
CREATE POLICY "Anyone can view event courts"
  ON event_courts FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert event courts"
  ON event_courts FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete event courts"
  ON event_courts FOR DELETE
  TO authenticated
  USING (true);

-- Policies for event_signups (public read and insert for members, staff manage)
CREATE POLICY "Anyone can view event signups"
  ON event_signups FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert event signups"
  ON event_signups FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete event signups"
  ON event_signups FOR DELETE
  TO authenticated
  USING (true);

-- Policies for lessons (public read, staff write)
CREATE POLICY "Anyone can view lessons"
  ON lessons FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert lessons"
  ON lessons FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update lessons"
  ON lessons FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete lessons"
  ON lessons FOR DELETE
  TO authenticated
  USING (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_courts_location ON courts(location_id);
CREATE INDEX IF NOT EXISTS idx_reservations_court ON reservations(court_id);
CREATE INDEX IF NOT EXISTS idx_reservations_time ON reservations(start_at, end_at);
CREATE INDEX IF NOT EXISTS idx_events_type ON events(type_id);
CREATE INDEX IF NOT EXISTS idx_events_time ON events(start_at, end_at);
CREATE INDEX IF NOT EXISTS idx_event_courts_event ON event_courts(event_id);
CREATE INDEX IF NOT EXISTS idx_event_courts_court ON event_courts(court_id);
CREATE INDEX IF NOT EXISTS idx_event_signups_event ON event_signups(event_id);
CREATE INDEX IF NOT EXISTS idx_lessons_court ON lessons(court_id);
CREATE INDEX IF NOT EXISTS idx_lessons_time ON lessons(start_at, end_at);