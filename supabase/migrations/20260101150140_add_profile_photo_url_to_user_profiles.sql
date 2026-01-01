/*
  # Add Profile Photo Support

  1. Changes
    - Add `profile_photo_url` column to `user_profiles` table to store user profile photos
    - Column is nullable to allow users without profile photos
  
  2. Notes
    - Profile photos will be stored in Supabase Storage
    - The URL will reference the storage path
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'profile_photo_url'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN profile_photo_url text;
  END IF;
END $$;