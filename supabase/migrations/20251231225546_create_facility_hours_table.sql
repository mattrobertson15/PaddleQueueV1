/*
  # Create Facility Hours Table

  1. New Tables
    - `facility_hours`
      - `id` (uuid, primary key)
      - `day_of_week` (integer, nullable) - 0=Sunday, 1=Monday, ..., 6=Saturday. NULL for one-time overrides
      - `specific_date` (date, nullable) - For one-time schedule overrides (e.g., holidays)
      - `open_time` (time, nullable) - Facility opening time
      - `close_time` (time, nullable) - Facility closing time
      - `is_closed` (boolean) - True if facility is closed on this day/date
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Constraints
    - Either day_of_week OR specific_date must be set (not both)
    - Only one record per day_of_week (for standard hours)
    - Only one record per specific_date (for one-time overrides)
    - If is_closed is true, open_time and close_time can be null

  3. Security
    - Enable RLS on facility_hours table
    - Anyone can view facility hours (public read)
    - Only authenticated users can manage facility hours

  4. Indexes
    - Index on day_of_week for quick standard hours lookup
    - Index on specific_date for quick one-time override lookup
*/

-- Create facility_hours table
CREATE TABLE IF NOT EXISTS facility_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week integer CHECK (day_of_week >= 0 AND day_of_week <= 6),
  specific_date date,
  open_time time,
  close_time time,
  is_closed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT day_or_date_required CHECK (
    (day_of_week IS NOT NULL AND specific_date IS NULL) OR
    (day_of_week IS NULL AND specific_date IS NOT NULL)
  ),
  CONSTRAINT times_required_when_open CHECK (
    is_closed = true OR (open_time IS NOT NULL AND close_time IS NOT NULL)
  ),
  CONSTRAINT unique_day_of_week UNIQUE (day_of_week),
  CONSTRAINT unique_specific_date UNIQUE (specific_date)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_facility_hours_day ON facility_hours(day_of_week) WHERE day_of_week IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_facility_hours_date ON facility_hours(specific_date) WHERE specific_date IS NOT NULL;

-- Enable RLS
ALTER TABLE facility_hours ENABLE ROW LEVEL SECURITY;

-- Policies for facility_hours (public read, staff write)
CREATE POLICY "Anyone can view facility hours"
  ON facility_hours FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert facility hours"
  ON facility_hours FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update facility hours"
  ON facility_hours FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete facility hours"
  ON facility_hours FOR DELETE
  TO authenticated
  USING (true);

-- Insert default facility hours (6 AM to 8 PM, 7 days a week)
INSERT INTO facility_hours (day_of_week, open_time, close_time, is_closed) VALUES
  (0, '06:00:00', '20:00:00', false),
  (1, '06:00:00', '20:00:00', false),
  (2, '06:00:00', '20:00:00', false),
  (3, '06:00:00', '20:00:00', false),
  (4, '06:00:00', '20:00:00', false),
  (5, '06:00:00', '20:00:00', false),
  (6, '06:00:00', '20:00:00', false)
ON CONFLICT (day_of_week) DO NOTHING;