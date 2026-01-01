/*
  # Fix Storage RLS Policy for Avatar Uploads

  1. Changes
    - Drop existing INSERT policy that may be too restrictive
    - Create a new, simpler INSERT policy for authenticated users
    - Policy allows authenticated users to upload files in profile-photos folder
    - Filename must start with their user ID

  2. Security
    - Users can only upload files that start with their own user ID
    - Files must be in the profile-photos folder
    - Only authenticated users can upload
*/

-- Drop the existing insert policy
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;

-- Create a simpler, more robust insert policy
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = 'profile-photos'
    AND (name LIKE 'profile-photos/' || auth.uid()::text || '-%' OR name LIKE 'profile-photos/' || auth.uid()::text || '.%')
  );