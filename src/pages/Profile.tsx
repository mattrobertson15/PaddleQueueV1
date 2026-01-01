import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Mail, Phone, User as UserIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import ExpandableCard from '../components/ExpandableCard';
import Button from '../components/Button';
import { updateProfile, uploadProfilePhoto, deleteProfilePhoto, updateUserEmail } from '../services/profiles';

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone || '');
      setProfilePhotoUrl(profile.profile_photo_url || '');
    }
    if (user) {
      setEmail(user.email || '');
    }
  }, [profile, user]);

  if (!user || !profile) {
    navigate('/login');
    return null;
  }

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    setIsUploading(true);
    try {
      if (profilePhotoUrl) {
        await deleteProfilePhoto(profilePhotoUrl);
      }

      const photoUrl = await uploadProfilePhoto(user.id, file);
      await updateProfile(user.id, { profile_photo_url: photoUrl });
      setProfilePhotoUrl(photoUrl);
      await refreshProfile();
      toast.success('Profile photo updated');
    } catch (error: any) {
      console.error('Error uploading photo:', error);
      toast.error(error.message || 'Failed to upload photo');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!profilePhotoUrl || !confirm('Remove profile photo?')) return;

    setIsUploading(true);
    try {
      await deleteProfilePhoto(profilePhotoUrl);
      await updateProfile(user.id, { profile_photo_url: null });
      setProfilePhotoUrl('');
      await refreshProfile();
      toast.success('Profile photo removed');
    } catch (error: any) {
      console.error('Error removing photo:', error);
      toast.error(error.message || 'Failed to remove photo');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveAccount = async () => {
    if (!fullName.trim()) {
      toast.error('Name is required');
      return;
    }

    setIsSaving(true);
    try {
      await updateProfile(user.id, {
        full_name: fullName,
        phone: phone.trim() || null,
      });

      if (email !== user.email) {
        await updateUserEmail(email);
        toast.success('Profile updated. Please check your email to confirm the new address.');
      } else {
        toast.success('Profile updated');
      }

      await refreshProfile();
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const formatMembershipType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  const formatDate = (date: string | null) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>
        <p className="mt-2 text-gray-600">Manage your account settings and preferences</p>
      </div>

      <div className="space-y-4">
        <ExpandableCard title="Account">
          <div className="space-y-6">
            <div className="flex items-start space-x-6">
              <div className="flex-shrink-0">
                <div className="relative">
                  {profilePhotoUrl ? (
                    <img
                      src={profilePhotoUrl}
                      alt="Profile"
                      className="h-24 w-24 rounded-full object-cover border-2 border-gray-200"
                    />
                  ) : (
                    <div className="h-24 w-24 rounded-full bg-gray-200 flex items-center justify-center">
                      <UserIcon className="h-12 w-12 text-gray-400" />
                    </div>
                  )}
                  <button
                    onClick={handlePhotoClick}
                    disabled={isUploading}
                    className="absolute bottom-0 right-0 p-2 bg-green-600 rounded-full text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-medium text-gray-900">Profile Photo</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Upload a photo to personalize your account
                </p>
                {profilePhotoUrl && (
                  <button
                    onClick={handleRemovePhoto}
                    disabled={isUploading}
                    className="mt-2 text-sm text-red-600 hover:text-red-700 disabled:opacity-50"
                  >
                    Remove photo
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                <div className="flex items-center mb-1">
                  <UserIcon className="h-4 w-4 mr-2" />
                  Full Name
                </div>
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                <div className="flex items-center mb-1">
                  <Phone className="h-4 w-4 mr-2" />
                  Phone Number
                </div>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 123-4567"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                <div className="flex items-center mb-1">
                  <Mail className="h-4 w-4 mr-2" />
                  Email Address
                </div>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              <p className="mt-1 text-sm text-gray-500">
                Changing your email will require verification
              </p>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-200">
              <Button onClick={handleSaveAccount} disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </ExpandableCard>

        <ExpandableCard title="Membership">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Membership Type</label>
              <div className="mt-2">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  profile.membership_type === 'member'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {formatMembershipType(profile.membership_type)}
                </span>
              </div>
            </div>

            {profile.membership_expires_at && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Expires</label>
                <p className="mt-1 text-gray-900">{formatDate(profile.membership_expires_at)}</p>
              </div>
            )}

            <div className="pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-500">
                Contact staff to upgrade your membership or manage your subscription.
              </p>
            </div>
          </div>
        </ExpandableCard>

        <ExpandableCard title="DUPR Rating">
          <div className="text-center py-8">
            <p className="text-gray-500">DUPR integration coming soon</p>
            <p className="text-sm text-gray-400 mt-2">
              Track your official pickleball rating and connect with players at your skill level
            </p>
          </div>
        </ExpandableCard>
      </div>
    </div>
  );
}
