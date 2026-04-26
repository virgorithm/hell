import React, { useEffect, useMemo, useState } from 'react';
import api from '../api';

const initialProfile = {
  first_name: '',
  last_name: '',
  email: '',
  bio: '',
  phone_number: '',
  date_of_birth: '',
  address: '',
  emergency_contact_name: '',
  emergency_contact_number: '',
  department: '',
  position: '',
  employee_id: '',
  profile_picture: null,
  profile_picture_url: null,
  username: '',
  role: '',
};

const completionFields = [
  'first_name',
  'last_name',
  'email',
  'phone_number',
  'address',
  'department',
  'position',
  'emergency_contact_name',
  'emergency_contact_number',
];

const syncStoredProfile = (profileData) => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem('profile_summary', JSON.stringify(profileData));
  } catch (error) {
    console.error('Failed to store profile summary', error);
  }

  window.dispatchEvent(new CustomEvent('profile-updated', { detail: profileData }));
};

function MyProfile() {
  const [profile, setProfile] = useState(initialProfile);
  const [savedProfile, setSavedProfile] = useState(initialProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [message, setMessage] = useState('');
  const [messageTone, setMessageTone] = useState('success');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/profile/');
      setProfile(response.data);
      setSavedProfile(response.data);
      setPreviewImage(response.data.profile_picture_url || null);
      syncStoredProfile(response.data);
    } catch (error) {
      console.error('Error fetching profile:', error);
      setMessageTone('error');
      setMessage('Failed to load profile data.');
    } finally {
      setLoading(false);
    }
  };

  const profileCompletion = useMemo(() => {
    const completed = completionFields.filter((field) => String(profile[field] || '').trim()).length;
    return Math.round((completed / completionFields.length) * 100);
  }, [profile]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files[0];
    if (!file) {
      return;
    }

    setProfile((current) => ({
      ...current,
      profile_picture: file,
    }));

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      setPreviewImage(loadEvent.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleEditClick = () => {
    setMessage('');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setProfile(savedProfile);
    setPreviewImage(savedProfile.profile_picture_url || null);
    setMessage('');
    setIsEditing(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const formData = new FormData();

      Object.keys(profile).forEach((key) => {
        if (!['profile_picture', 'profile_picture_url', 'id', 'username', 'role'].includes(key)) {
          formData.append(key, profile[key] ?? '');
        }
      });

      if (profile.profile_picture instanceof File) {
        formData.append('profile_picture', profile.profile_picture);
      }

      const response = await api.patch('/profile/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setProfile(response.data);
      setSavedProfile(response.data);
      setPreviewImage(response.data.profile_picture_url || previewImage || null);
      syncStoredProfile(response.data);
      setMessageTone('success');
      setMessage('Profile updated successfully.');
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating profile:', error);
      setMessageTone('error');
      setMessage('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const inputClassName = `w-full rounded-lg border px-4 py-3 transition-colors ${
    isEditing
      ? 'border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500'
      : 'border-slate-200 bg-slate-50 text-slate-600'
  }`;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-sky-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl bg-white shadow-lg">
          <div className="bg-gradient-to-r from-sky-600 to-blue-600 px-8 py-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="text-3xl font-bold text-white">My Profile</h1>
                <p className="mt-2 text-sky-100">View your account details and only edit them when you choose.</p>
              </div>
              <div className="rounded-2xl bg-white/15 px-4 py-3 text-sm text-white">
                Profile completion: <span className="font-semibold">{profileCompletion}%</span>
              </div>
            </div>
          </div>

          <div className="border-b border-slate-200 bg-slate-50 px-8 py-5">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Username</p>
                <p className="mt-2 text-base font-semibold text-slate-900">{profile.username || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Role</p>
                <p className="mt-2 text-base font-semibold capitalize text-slate-900">{profile.role || 'Not set'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Mode</p>
                <p className="mt-2 text-base font-semibold text-slate-900">{isEditing ? 'Editing enabled' : 'View only'}</p>
              </div>
            </div>
          </div>

          {message ? (
            <div className={`mx-8 mt-6 rounded-xl px-4 py-3 text-sm ${
              messageTone === 'error'
                ? 'border border-rose-200 bg-rose-50 text-rose-700'
                : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}>
              {message}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="p-8">
            <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-6">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-slate-200">
                  {previewImage ? (
                    <img src={previewImage} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-2xl text-slate-400">P</span>
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-slate-800">Profile Picture</h2>
                  <p className="mt-1 text-sm text-slate-500">JPG, PNG, or GIF. Max size 5MB.</p>
                  {isEditing ? (
                    <label className="mt-3 inline-flex cursor-pointer items-center rounded-lg bg-sky-600 px-4 py-2 text-white transition-colors hover:bg-sky-700">
                      <span>Choose Image</span>
                      <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                    </label>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                {!isEditing ? (
                  <button
                    type="button"
                    onClick={handleEditClick}
                    className="rounded-lg bg-sky-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-sky-700"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-lg bg-sky-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="mb-8">
              <h2 className="mb-4 text-xl font-semibold text-slate-800">Personal Information</h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">First Name</label>
                  <input type="text" name="first_name" value={profile.first_name || ''} onChange={handleInputChange} disabled={!isEditing} className={inputClassName} />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Last Name</label>
                  <input type="text" name="last_name" value={profile.last_name || ''} onChange={handleInputChange} disabled={!isEditing} className={inputClassName} />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Email</label>
                  <input type="email" name="email" value={profile.email || ''} onChange={handleInputChange} disabled={!isEditing} className={inputClassName} />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Phone Number</label>
                  <input type="tel" name="phone_number" value={profile.phone_number || ''} onChange={handleInputChange} disabled={!isEditing} className={inputClassName} />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Date of Birth</label>
                  <input type="date" name="date_of_birth" value={profile.date_of_birth || ''} onChange={handleInputChange} disabled={!isEditing} className={inputClassName} />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Address</label>
                  <textarea name="address" value={profile.address || ''} onChange={handleInputChange} disabled={!isEditing} rows={3} className={inputClassName} />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Bio</label>
                  <textarea name="bio" value={profile.bio || ''} onChange={handleInputChange} disabled={!isEditing} rows={4} className={inputClassName} />
                </div>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="mb-4 text-xl font-semibold text-slate-800">Work Information</h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Department</label>
                  <input type="text" name="department" value={profile.department || ''} onChange={handleInputChange} disabled={!isEditing} className={inputClassName} />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Position</label>
                  <input type="text" name="position" value={profile.position || ''} onChange={handleInputChange} disabled={!isEditing} className={inputClassName} />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Employee ID</label>
                  <input type="text" name="employee_id" value={profile.employee_id || ''} onChange={handleInputChange} disabled={!isEditing} className={inputClassName} />
                </div>
              </div>
            </div>

            <div>
              <h2 className="mb-4 text-xl font-semibold text-slate-800">Emergency Contact</h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Contact Name</label>
                  <input type="text" name="emergency_contact_name" value={profile.emergency_contact_name || ''} onChange={handleInputChange} disabled={!isEditing} className={inputClassName} />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Contact Number</label>
                  <input type="tel" name="emergency_contact_number" value={profile.emergency_contact_number || ''} onChange={handleInputChange} disabled={!isEditing} className={inputClassName} />
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default MyProfile;
