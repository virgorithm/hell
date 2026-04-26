import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const STORAGE_KEY = 'profile_summary';

const readStoredProfile = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    return rawValue ? JSON.parse(rawValue) : null;
  } catch (error) {
    console.error('Failed to read stored profile summary', error);
    return null;
  }
};

const writeStoredProfile = (profile) => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (error) {
    console.error('Failed to store profile summary', error);
  }
};

const buildInitials = (profile, fallbackTitle) => {
  const first = String(profile?.first_name || '').trim();
  const last = String(profile?.last_name || '').trim();
  if (first || last) {
    return `${first[0] || ''}${last[0] || ''}`.toUpperCase() || String(fallbackTitle || 'U').charAt(0).toUpperCase();
  }

  const username = String(profile?.username || '').trim();
  if (username) {
    return username.charAt(0).toUpperCase();
  }

  return String(fallbackTitle || 'U').charAt(0).toUpperCase();
};

const buildDisplayName = (profile, fallbackTitle) => {
  const fullName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim();
  if (fullName) {
    return fullName;
  }

  return profile?.username || fallbackTitle;
};

function HeaderProfileChip({ href, variant = 'admin', fallbackTitle, fallbackSubtitle }) {
  const [profile, setProfile] = useState(() => readStoredProfile());

  useEffect(() => {
    let isMounted = true;

    const syncProfile = (nextProfile) => {
      if (!isMounted || !nextProfile) {
        return;
      }
      setProfile(nextProfile);
      writeStoredProfile(nextProfile);
    };

    const loadProfile = async () => {
      try {
        const response = await api.get('/profile/');
        syncProfile(response.data);
      } catch (error) {
        console.error('Failed to load header profile summary', error);
      }
    };

    const handleProfileUpdated = (event) => {
      if (event.detail) {
        syncProfile(event.detail);
        return;
      }

      const storedProfile = readStoredProfile();
      if (storedProfile) {
        syncProfile(storedProfile);
      }
    };

    loadProfile();
    window.addEventListener('profile-updated', handleProfileUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener('profile-updated', handleProfileUpdated);
    };
  }, []);

  const displayName = useMemo(() => buildDisplayName(profile, fallbackTitle), [profile, fallbackTitle]);
  const initials = useMemo(() => buildInitials(profile, fallbackTitle), [profile, fallbackTitle]);
  const subtitle = useMemo(() => {
    const position = String(profile?.position || '').trim();
    const department = String(profile?.department || '').trim();
    if (position && department) {
      return `${position} · ${department}`;
    }
    if (position) {
      return position;
    }
    if (department) {
      return department;
    }
    return fallbackSubtitle;
  }, [fallbackSubtitle, profile]);

  const isAdmin = variant === 'admin';
  const containerClassName = isAdmin
    ? 'group flex items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 transition hover:border-slate-300 hover:bg-white'
    : 'group flex items-center gap-3 rounded-full border border-blue-200 bg-blue-50 px-3 py-2 transition hover:border-blue-300 hover:bg-blue-100';
  const titleClassName = isAdmin
    ? 'text-sm font-medium text-gray-800 group-hover:text-blue-600'
    : 'text-sm font-medium text-gray-800 group-hover:text-blue-700';
  const avatarClassName = isAdmin
    ? 'flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-blue-600 font-semibold text-white'
    : 'flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-blue-600 font-semibold text-white';

  return (
    <Link to={href} className={containerClassName}>
      <div className="text-right">
        <p className={titleClassName}>{displayName}</p>
        <p className="text-xs text-gray-500">{subtitle}</p>
      </div>
      <div className={avatarClassName}>
        {profile?.profile_picture_url ? (
          <img
            src={profile.profile_picture_url}
            alt={displayName}
            className="h-full w-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>
    </Link>
  );
}

export default HeaderProfileChip;
