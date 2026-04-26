import React from 'react';
import { Link } from 'react-router-dom';

const footerContent = {
  public: {
    brand: 'CSWDO',
    slogan: 'Lucena City Childcare Support System',
    description:
      'A cleaner digital workspace for child development records, reporting, and local service planning.',
    menuLinks: [
      { label: 'Login', to: '/' },
      { label: 'Create Account', to: '/register' },
    ],
    aboutLinks: [
      { label: 'Planning', to: '/register' },
      { label: 'Research', to: '/' },
      { label: 'Coordination', to: '/register' },
    ],
    serviceLinks: [
      { label: 'Records', to: '/' },
      { label: 'Reports', to: '/register' },
      { label: 'Monitoring', to: '/' },
    ],
  },
  admin: {
    brand: 'CSWDO',
    slogan: 'Admin Command and Oversight',
    description:
      'Monitor centers, review reports, and guide citywide daycare operations with better visibility.',
    menuLinks: [
      { label: 'Dashboard', to: '/admin' },
      { label: 'Reports', to: '/admin/reports' },
      { label: 'About', to: '/admin/about' },
    ],
    aboutLinks: [
      { label: 'Overview', to: '/admin' },
      { label: 'Centers', to: '/admin/daycare-centers' },
      { label: 'Analytics', to: '/admin/analytics' },
    ],
    serviceLinks: [
      { label: 'Reports', to: '/admin/reports' },
      { label: 'Accreditation', to: '/admin/accreditation' },
      { label: 'Programs', to: '/admin/programs' },
    ],
  },
  role: {
    brand: 'CSWDO',
    slogan: 'Shared Tools for Service Teams',
    description:
      'Built to keep records, reporting, and service decisions aligned across field and office teams.',
    menuLinks: [
      { label: 'Dashboard', to: null },
      { label: 'Profile', to: null },
      { label: 'About', to: null },
    ],
    aboutLinks: [
      { label: 'Team Access', to: null },
      { label: 'Coordination', to: null },
      { label: 'Updates', to: null },
    ],
    serviceLinks: [
      { label: 'Records', to: null },
      { label: 'Reporting', to: null },
      { label: 'Monitoring', to: null },
    ],
  },
};

const roleLinkMap = {
  cdw: {
    dashboard: '/cdw',
    profile: '/cdw/profile',
    about: '/cdw/about',
  },
  staff: {
    dashboard: '/staff',
    profile: '/staff/profile',
    about: '/staff/about',
  },
  cho: {
    dashboard: '/cho',
    profile: '/cho/profile',
    about: '/cho/about',
  },
  planning: {
    dashboard: '/planning',
    profile: '/planning/profile',
    about: '/planning/about',
  },
};

function Footer({ variant = 'public', role }) {
  const content = footerContent[variant] || footerContent.public;
  const roleLinks = role ? roleLinkMap[role] || roleLinkMap.staff : roleLinkMap.staff;
  const menuLinks = variant === 'role' && roleLinks
    ? [
        { label: 'Dashboard', to: roleLinks.dashboard },
        { label: 'Profile', to: roleLinks.profile },
        { label: 'About', to: roleLinks.about },
      ]
    : content.menuLinks;
  const aboutLinks = variant === 'role' && roleLinks
    ? [
        { label: 'Team Access', to: roleLinks.dashboard },
        { label: 'Coordination', to: roleLinks.about },
        { label: 'Updates', to: roleLinks.profile },
      ]
    : content.aboutLinks;
  const serviceLinks = variant === 'role' && roleLinks
    ? [
        { label: 'Records', to: roleLinks.dashboard },
        { label: 'Reporting', to: roleLinks.dashboard },
        { label: 'Monitoring', to: roleLinks.about },
      ]
    : content.serviceLinks;
  const renderLink = (item) => (
    <Link
      key={item.label}
      to={item.to}
      className="text-sm text-slate-500 transition hover:text-[#ef4444]"
    >
      {item.label}
    </Link>
  );

  return (
    <footer className="mt-10">
      <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_22px_70px_-42px_rgba(15,23,42,0.4)]">
        <div className="grid gap-8 px-6 py-8 sm:px-8 lg:grid-cols-[1.3fr_0.9fr_0.9fr_0.9fr_1.1fr] lg:px-10">
          <div>
            <h2 className="text-3xl font-black uppercase tracking-tight text-slate-900">
              {content.brand}
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#ef4444]">
              {content.slogan}
            </p>
            <div className="mt-5 h-px w-full bg-slate-200" />
            <p className="mt-5 max-w-xs text-sm leading-7 text-slate-500">
              {content.description}
            </p>
            <div className="mt-6 flex items-center gap-3">
              {['F', 'T', 'I', 'W'].map((item) => (
                <span
                  key={item}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-500 transition hover:border-[#ef4444] hover:text-[#ef4444]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">About</h3>
            <div className="mt-4 flex flex-col gap-3">
              {aboutLinks.map(renderLink)}
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">Menu</h3>
            <div className="mt-4 flex flex-col gap-3">
              {menuLinks.map(renderLink)}
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">Services</h3>
            <div className="mt-4 flex flex-col gap-3">
              {serviceLinks.map(renderLink)}
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">Contact</h3>
            <div className="mt-4 space-y-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">Address:</p>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Ground Floor, City Hall Annex, Barangay Isabang, Lucena City, Quezon, Philippines
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Call:</p>
                <p className="mt-1 text-sm text-slate-500">+63 42 710 0000</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Email:</p>
                <p className="mt-1 text-sm text-slate-500">cswdo@lucena.gov.ph</p>
              </div>
              <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-3">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Coordinates</p>
                    <p className="mt-1 text-sm font-medium text-slate-700">13.946563, 121.589556</p>
                  </div>
                  <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-[#ef4444]">
                    City Hall Annex
                  </span>
                </div>
                <div className="relative h-32 overflow-hidden rounded-[14px] border border-slate-200 bg-[linear-gradient(135deg,#f8fafc_0%,#eef2ff_100%)]">
                  <div className="absolute left-3 top-3 rounded-full bg-white/90 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 shadow-sm">
                    Lucena City Government Complex
                  </div>
                  <div className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2 py-1 text-[10px] font-medium text-slate-500 shadow-sm">
                    Barangay Isabang
                  </div>
                <div className="absolute inset-0 opacity-70">
                  <div className="absolute left-2 top-6 h-px w-40 rotate-[12deg] bg-slate-300" />
                  <div className="absolute left-0 top-16 h-px w-44 -rotate-[10deg] bg-slate-300" />
                  <div className="absolute left-10 top-0 h-40 w-px rotate-[8deg] bg-slate-300" />
                  <div className="absolute right-10 top-0 h-40 w-px -rotate-[15deg] bg-slate-300" />
                  <div className="absolute bottom-7 left-5 h-10 w-20 rounded-full bg-sky-200/70 blur-xl" />
                  <div className="absolute bottom-5 right-3 h-12 w-24 rounded-full bg-emerald-200/60 blur-xl" />
                </div>
                  <div className="absolute left-[58%] top-[46%] flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#ef4444] shadow-lg shadow-red-300/70">
                    <span className="h-2.5 w-2.5 rounded-full bg-white" />
                  </div>
                  <div className="absolute left-[58%] top-[46%] h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-300/80 bg-red-300/10" />
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  Landmark: Inside or near the Lucena City Government Complex / City Hall Annex.
                </p>
                <a
                  href="https://www.google.com/maps?q=13.946563,121.589556"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex text-xs font-semibold text-[#ef4444] transition hover:text-red-600"
                >
                  Open in Google Maps
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 pb-6 sm:px-8 lg:px-10">
          <div className="rounded-[14px] border border-slate-300 bg-slate-50 px-5 py-3 text-center text-sm font-medium text-slate-700">
            Thank you for supporting better daycare coordination in Lucena City.
          </div>
        </div>

        <div className="flex flex-col gap-3 bg-[#161628] px-6 py-4 text-xs text-slate-300 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div className="flex flex-wrap items-center gap-4">
            <span>Privacy Policy</span>
            <span className="hidden text-slate-500 sm:inline">|</span>
            <span>Our History</span>
            <span className="hidden text-slate-500 sm:inline">|</span>
            <span>What We Do</span>
          </div>
          <p>&copy; 2026 CSWDO Lucena City. Built for childcare service support.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
