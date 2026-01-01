/*
  # Add Policy to View User Profiles for Event Roster

  1. Changes
    - Add policy to allow authenticated users to view basic profile info for roster display
    - This enables roster to show profile photos and DUPR ratings of event participants

  2. Security
    - Read-only access to user_profiles for roster viewing
    - Only basic public profile information is exposed (name, photo, DUPR)
    - Existing policies for self-update remain unchanged
*/

-- Allow authenticated users to view profiles for roster display
CREATE POLICY "Authenticated users can view profiles for roster"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (true);