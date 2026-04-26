import React from 'react';
import { NavLink } from 'react-router-dom';

const defaultNavItems = [
  { href: '/admin', label: 'Dashboard', icon: 'DB' },
  { href: '/admin/daycare-centers', label: 'CDC Directory', icon: 'DC' },
  { href: '/admin/reports', label: 'Reports', icon: 'RP' },
  { href: '/admin/analytics', label: 'Analytics', icon: 'AN' },
  { href: '/admin/accreditation', label: 'Accreditation', icon: 'AC' },
  { href: '/admin/snp', label: 'SNP Program', icon: 'SN' },
  { href: '/admin/cdc-registration', label: 'CDC Registration', icon: 'CR' },
  { href: '/admin/profile', label: 'My Profile', icon: 'PR' },
];

const Sidebar = ({ navItems = defaultNavItems, collapsed = false, onToggle }) => {
  const widthClass = collapsed ? 'w-20' : 'w-64';
  const labelVisibility = collapsed ? 'hidden' : 'block';

  return (
    <aside className={`fixed inset-y-0 left-0 z-40 ${widthClass} overflow-y-auto bg-blue-600 text-white shadow-lg transition-all duration-300`}>
      <div className={`border-b border-blue-700 ${collapsed ? 'p-4' : 'p-6'}`}>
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
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/50"
            >
              <span className="text-sm">{collapsed ? '»' : '«'}</span>
            </button>
          )}
        </div>
      </div>

      <nav className="p-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.href}>
              <NavLink
                to={item.href}
                title={item.label}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 transition ${
                    isActive
                      ? 'bg-blue-700 font-semibold'
                      : 'text-blue-100 hover:bg-blue-700 hover:text-white'
                  }`
                }
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white/10 text-xs font-bold">
                  {item.icon}
                </span>
                <span className={labelVisibility}>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
