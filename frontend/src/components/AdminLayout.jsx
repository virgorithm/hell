import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import LogoutButton from './LogoutButton';
import NotificationBell from './NotificationBell';
import HeaderProfileChip from './HeaderProfileChip';
import Footer from './Footer';

function AdminLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = window.localStorage.getItem('cswdoSidebarCollapsed');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    window.localStorage.setItem('cswdoSidebarCollapsed', JSON.stringify(isSidebarCollapsed));
  }, [isSidebarCollapsed]);
  const navItems = [
    { href: '/admin', label: 'Dashboard', icon: 'DB' },
    { href: '/admin/notifications', label: 'Notifications', icon: 'NT' },
    { href: '/admin/daycare-centers', label: 'CDC Directory', icon: 'DC' },
    { href: '/admin/reports', label: 'Reports', icon: 'RP' },
    { href: '/admin/population-data', label: 'Population Data', icon: 'PD' },
    { href: '/admin/population-map', label: 'Map Visualization', icon: 'PM' },
    { href: '/admin/analytics', label: 'Analytics', icon: 'AN' },
    { href: '/admin/national-benchmark', label: 'National Benchmark', icon: 'NB' },
    { href: '/admin/accreditation', label: 'Accreditation', icon: 'AC' },
    { href: '/admin/programs', label: 'Programs', icon: 'PG' },
    { href: '/admin/curriculum-assessment', label: 'Curriculum', icon: 'CV' },
    { href: '/admin/snp', label: 'SNP Program', icon: 'SN' },
    { href: '/admin/cdc-registration', label: 'CDC Registration', icon: 'CR' },
    { href: '/admin/profile', label: 'My Profile', icon: 'PR' },
    { href: '/admin/about', label: 'About Us', icon: 'AU' },
  ];

  const layoutMarginClass = isSidebarCollapsed ? 'ml-20' : 'ml-64';

  return (
    <div className="min-h-screen bg-gray-100">
      <Sidebar
        navItems={navItems}
        collapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed((prev) => !prev)}
      />

      <div className={`${layoutMarginClass} flex min-h-screen flex-col transition-all duration-300`}>
        <header className="sticky top-0 z-20 border-b border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed((prev) => !prev)}
                title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200"
              >
                {isSidebarCollapsed ? 'Show menu' : 'Hide menu'}
              </button>
              <div>
                <h1 className="text-2xl font-semibold text-gray-800">Admin Dashboard</h1>
                <p className="text-sm text-gray-500">Welcome to CSWD Decision Support System</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <NotificationBell />
              <div className="hidden items-center gap-3 sm:flex">
                <HeaderProfileChip
                  href="/admin/profile"
                  variant="admin"
                  fallbackTitle="Admin"
                  fallbackSubtitle="Lucena City"
                />
              </div>
              <LogoutButton className="ml-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>

        <div className="px-6 pb-6">
          <Footer variant="admin" />
        </div>
      </div>
    </div>
  );
}

export default AdminLayout;
