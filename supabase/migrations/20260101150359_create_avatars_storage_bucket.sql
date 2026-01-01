/*
  # Create Storage Bucket for Profile Photos

  1. New Storage Bucket
    - Create `avatars` bucket for storing user profile photos
    - Bucket is public for easy access to profile photos
    - Files are organized in `profile-photos/` directory
  
  2. Security
    - Users can upload their own profile photos
    - Users can update their own profile photos
    - Users can delete their own profile photos
    - All users can view profile photos (public bucket)
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload their own avatar"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = 'profile-photos' AND
    auth.uid()::text = (string_to_array(storage.filename(name), '-'))[1]
  );

CREATE POLICY "Users can update their own avatar"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = 'profile-photos' AND
    auth.uid()::text = (string_to_array(storage.filename(name), '-'))[1]
  );

CREATE POLICY "Users can delete their own avatar"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = 'profile-photos' AND
    auth.uid()::text = (string_to_array(storage.filename(name), '-'))[1]
  );

CREATE POLICY "Anyone can view avatars"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'avatars');