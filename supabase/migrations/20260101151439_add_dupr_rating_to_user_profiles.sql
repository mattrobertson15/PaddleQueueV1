/*
  # Add DUPR Rating to User Profiles

  1. Changes
    - Add `dupr_rating` column to user_profiles table
    - This allows users to link their DUPR (Dynamic Universal Pickleball Rating)
    - Field is nullable since not all users will have or want to link their DUPR

  2. Security
    - No RLS changes needed - existing policies cover this field
    - Users can update their own DUPR rating
    - Staff can view all DUPR ratings
*/

-- Add dupr_rating column to user_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'dupr_rating'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN dupr_rating numeric(4, 2);
  END IF;
END $$;