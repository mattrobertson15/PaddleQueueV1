/*
  # Add Policy to View Event Roster

  1. Changes
    - Add policy to allow anyone to view event signups for roster display
    - This enables both authenticated users and staff to see who's signed up for events

  2. Security
    - Read-only access to event_signups for roster viewing
    - Existing policies for insert/delete remain unchanged
*/

-- Allow anyone (authenticated users) to view event signups for roster
CREATE POLICY "Anyone can view event signups for roster"
  ON event_signups FOR SELECT
  TO authenticated
  USING (true);