import React, { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import LogoutButton from './LogoutButton';
import NotificationBell from './NotificationBell';
import HeaderProfileChip from './HeaderProfileChip';
import Footer from './Footer';

const roleInfo = {
  cdw: {
    title: 'CDW',
    icon: 'CD',
    fullTitle: 'Child Development Worker',
    navItems: [
      { label: 'Dashboard', icon: 'DB', href: '/cdw' },
      { label: 'Notifications', icon: 'NT', href: '/cdw/notifications' },
      { label: 'Reports Center', icon: 'RP', href: '/cdw/reports' },
      { label: 'Accreditation', icon: 'AC', href: '/cdw/accreditation' },
      { label: 'Regular Programs', icon: 'PG', href: '/cdw/regular-programs' },
      { label: 'Curriculum', icon: 'CV', href: '/cdw/curriculum-assessment' },
      { label: 'Special Needs', icon: 'SN', href: '/cdw/special-needs' },
      { label: 'My Profile', icon: 'PR', href: '/cdw/profile' },
      { label: 'About Us', icon: 'AU', href: '/cdw/about' },
    ],
  },
  staff: {
    title: 'STAFF',
    icon: 'ST',
    fullTitle: 'CSWDO Staff',
    navItems: [
      { label: 'Dashboard', icon: 'DB', href: '/staff' },
      { label: 'Notifications', icon: 'NT', href: '/staff/notifications' },
      { label: 'Population Data', icon: 'PD', href: '/staff/population-data' },
      { label: 'Programs', icon: 'PR', href: '/staff/operations' },
      { label: 'Reports', icon: 'RP', href: '/staff/reports' },
      { label: 'National Benchmark', icon: 'NB', href: '/staff/national-benchmark' },
      { label: 'Regular Programs', icon: 'PG', href: '/staff/regular-programs' },
      { label: 'Curriculum', icon: 'CV', href: '/staff/curriculum-assessment' },
      { label: 'Special Needs Assessment', icon: 'SN', href: '/staff/special-needs' },
      { label: 'My Profile', icon: 'PR', href: '/staff/profile' },
      { label: 'About Us', icon: 'AU', href: '/staff/about' },
    ],
  },
  cho: {
    title: 'CHO',
    icon: 'CH',
    fullTitle: 'Child Health Officer',
    navItems: [
      { label: 'Dashboard', icon: 'DB', href: '/cho' },
      { label: 'Notifications', icon: 'NT', href: '/cho/notifications' },
      { label: 'Regular Programs', icon: 'PG', href: '/cho/regular-programs' },
      { label: 'Special Needs Assessment', icon: 'SN', href: '/cho/special-needs' },
      { label: 'Health Monitoring', icon: 'HM', href: '/cho/health-monitoring' },
      { label: 'Nutrition', icon: 'NT', href: '/cho/nutrition' },
      { label: 'Reports', icon: 'RP', href: '/cho/reports' },
      { label: 'My Profile', icon: 'PR', href: '/cho/profile' },
      { label: 'About Us', icon: 'AU', href: '/cho/about' },
    ],
  },
  planning: {
    title: 'PLANNING',
    icon: 'PL',
    fullTitle: 'Planning & Development',
    navItems: [
      { label: 'Dashboard', icon: 'DB', href: '/planning' },
      { label: 'Notifications', icon: 'NT', href: '/planning/notifications' },
      { label: 'Analytics', icon: 'AN', href: '/planning/analytics' },
      { label: 'National Benchmark', icon: 'NB', href: '/planning/national-benchmark' },
      { label: 'Coverage Maps', icon: 'CM', href: '/planning/coverage' },
      { label: 'Forecasts', icon: 'FC', href: '/planning/forecasts' },
      { label: 'My Profile', icon: 'PR', href: '/planning/profile' },
      { label: 'About Us', icon: 'AU', href: '/planning/about' },
    ],
  },
};

function RoleLayout({ role, children }) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = window.localStorage.getItem('cswdoSidebarCollapsed');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    window.localStorage.setItem('cswdoSidebarCollapsed', JSON.stringify(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  const info = roleInfo[role] || roleInfo.staff;
  const profileHref = {
    cdw: '/cdw/profile',
    staff: '/staff/profile',
    cho: '/cho/profile',
    planning: '/planning/profile',
  }[role] || '/admin/profile';

  const layoutMarginClass = isSidebarCollapsed ? 'ml-20' : 'ml-64';
  const sidebarWidthClass = isSidebarCollapsed ? 'w-20' : 'w-64';
  const labelVisibility = isSidebarCollapsed ? 'hidden' : 'block';

  return (
    <div className="min-h-screen bg-gray-100">
      <aside className={`fixed inset-y-0 left-0 z-40 ${sidebarWidthClass} overflow-y-auto bg-blue-600 text-white shadow-lg transition-all duration-300`}>
        <div className={`border-b border-blue-700 ${isSidebarCollapsed ? 'p-4' : 'p-6'}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg bg-white p-1 shadow-sm">
                <img src="/cswdo_logo.jpg" alt="CSWDO Lucena City logo" className="h-full w-full object-cover" />
              </div>
              <div className={labelVisibility}>
                <h2 className="text-lg font-bold">CSWDO</h2>
                <p className="text-xs text-blue-100">Lucena City</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((prev) => !prev)}
              title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/50"
            >
              <span className="text-sm">{isSidebarCollapsed ? '»' : '«'}</span>
            </button>
          </div>
        </div>

        <nav className="p-4">
          <ul className="space-y-2">
            {info.navItems.map((item) => (
              <li key={item.label}>
                <Link
                  to={item.href}
                  title={item.label}
                  className="flex items-center gap-3 rounded-lg px-4 py-3 text-blue-100 transition hover:bg-blue-700 hover:text-white"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white/10 text-xs font-bold">
                    {item.icon}
                  </span>
                  <span className={labelVisibility}>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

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
                <p className="text-sm text-gray-500">{info.fullTitle}</p>
                <h1 className="text-2xl font-semibold text-gray-800">{info.title} Dashboard</h1>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <NotificationBell />
              <div className="hidden items-center gap-3 sm:flex">
                <HeaderProfileChip
                  href={profileHref}
                  variant="role"
                  fallbackTitle={info.title}
                  fallbackSubtitle="Active"
                />
              </div>
              <LogoutButton className="ml-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-6">
          {children || <Outlet />}
        </main>

        <div className="px-6 pb-6">
          <Footer variant="role" role={role} />
        </div>
      </div>
    </div>
  );
}

export default RoleLayout;
