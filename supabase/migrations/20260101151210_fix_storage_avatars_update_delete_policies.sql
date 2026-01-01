/*
  # Fix Storage UPDATE and DELETE Policies

  1. Changes
    - Update the UPDATE policy to use simpler filename matching
    - Update the DELETE policy to use simpler filename matching
    - Ensures consistency with the INSERT policy

  2. Security
    - Users can only update/delete files that start with their own user ID
    - Files must be in the profile-photos folder
    - Only authenticated users can perform these operations
*/

-- Drop and recreate UPDATE policy
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = 'profile-photos'
    AND (name LIKE 'profile-photos/' || auth.uid()::text || '-%' OR name LIKE 'profile-photos/' || auth.uid()::text || '.%')
  )
  WITH CHECK (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = 'profile-photos'
    AND (name LIKE 'profile-photos/' || auth.uid()::text || '-%' OR name LIKE 'profile-photos/' || auth.uid()::text || '.%')
  );

-- Drop and recreate DELETE policy
DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
CREATE POLICY "Users can delete their own avatar"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = 'profile-photos'
    AND (name LIKE 'profile-photos/' || auth.uid()::text || '-%' OR name LIKE 'profile-photos/' || auth.uid()::text || '.%')
  );