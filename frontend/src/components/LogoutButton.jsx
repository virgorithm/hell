import React from 'react';

function LogoutButton({ className = '' }) {
  const handleLogout = () => {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    localStorage.removeItem('role');
    window.location.href = '/';
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className={className || 'border border-red-600 text-red-600 px-4 py-2 rounded'}
    >
      Logout
    </button>
  );
}

export default LogoutButton;
