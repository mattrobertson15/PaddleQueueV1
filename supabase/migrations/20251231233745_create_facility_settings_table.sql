/*
  # Create facility settings table for timezone configuration

  1. New Tables
    - `facility_settings`
      - `id` (uuid, primary key) - Unique identifier for settings record
      - `timezone` (text, not null) - IANA timezone identifier for the facility
      - `created_at` (timestamptz) - Timestamp when settings were created
      - `updated_at` (timestamptz) - Timestamp when settings were last updated

  2. Security
    - Enable RLS on `facility_settings` table
    - Add policy allowing anyone to read facility settings
    - Add policy allowing anyone to update facility settings (no auth required)

  3. Initial Data
    - Insert default settings with Eastern Time timezone

  ## Important Notes
  - Only one settings record should exist (enforced by application logic)
  - Timezone uses IANA timezone identifiers (e.g., 'America/New_York')
  - Public read/write access is intentional for this use case
*/

-- Create facility_settings table
CREATE TABLE IF NOT EXISTS facility_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timezone text NOT NULL DEFAULT 'America/New_York',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE facility_settings ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read facility settings
CREATE POLICY "Anyone can read facility settings"
  ON facility_settings
  FOR SELECT
  USING (true);

-- Allow anyone to update facility settings
CREATE POLICY "Anyone can update facility settings"
  ON facility_settings
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Insert default settings with Eastern Time
INSERT INTO facility_settings (timezone)
VALUES ('America/New_York')
ON CONFLICT DO NOTHING;