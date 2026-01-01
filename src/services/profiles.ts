import { supabase } from '../lib/supabase';

export interface ProfileUpdateData {
  full_name?: string;
  phone?: string | null;
  profile_photo_url?: string | null;
}

export async function updateProfile(userId: string, data: ProfileUpdateData) {
  const { data: profile, error } = await supabase
    .from('user_profiles')
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select()
    .maybeSingle();

  if (error) throw error;
  return profile;
}

export async function uploadProfilePhoto(userId: string, file: File): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}-${Date.now()}.${fileExt}`;
  const filePath = `profile-photos/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { data: { publicUrl } } = supabase.storage
    .from('avatars')
    .getPublicUrl(filePath);

  return publicUrl;
}

export async function deleteProfilePhoto(photoUrl: string) {
  const path = photoUrl.split('/').slice(-2).join('/');

  const { error } = await supabase.storage
    .from('avatars')
    .remove([path]);

  if (error) throw error;
}

export async function updateUserEmail(newEmail: string) {
  const { error } = await supabase.auth.updateUser({
    email: newEmail,
  });

  if (error) throw error;
}
