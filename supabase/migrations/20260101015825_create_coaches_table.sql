/*
  # Create Coaches Table

  1. New Tables
    - `coaches`
      - `id` (uuid, primary key) - Unique identifier for each coach
      - `name` (text, required) - Coach's full name
      - `availability_hours` (jsonb, required) - Day-by-day availability schedule
        Structure: Array of objects with {day: 0-6, available: boolean, startTime: "HH:MM", endTime: "HH:MM"}
        Day 0 = Sunday, Day 6 = Saturday
      - `status` (text, default 'active') - Coach status: 'active' or 'inactive'
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record last update timestamp

  2. Security
    - Enable RLS on `coaches` table
    - Add policies for anonymous access (select, insert, update, delete)
    - Allows full CRUD operations without authentication for facility management

  3. Indexes
    - Index on name for efficient searching
    - Index on status for filtering active/inactive coaches
*/

-- Create coaches table
CREATE TABLE IF NOT EXISTS coaches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  availability_hours jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_coaches_name ON coaches(name);
CREATE INDEX IF NOT EXISTS idx_coaches_status ON coaches(status);

-- Enable Row Level Security
ALTER TABLE coaches ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for anonymous access
CREATE POLICY "Allow anonymous select on coaches"
  ON coaches
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anonymous insert on coaches"
  ON coaches
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anonymous update on coaches"
  ON coaches
  FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow anonymous delete on coaches"
  ON coaches
  FOR DELETE
  TO anon
  USING (true);