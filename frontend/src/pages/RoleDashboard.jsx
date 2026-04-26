import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import RoleLayout from '../components/RoleLayout';
import NotificationHighlights from '../components/NotificationHighlights';

const roleDescriptions = {
  staff: 'CSWDO staff review incoming reports, monitor barangay population analytics, track program coverage, and support program coordination across the office.',
  cho: 'Observe child health and nutrition coordination across service areas.',
  planning: 'Use service metrics and coverage data to support city planning decisions.',
};

function DashboardCard({ label, value, tone = 'blue', hint }) {
  const tones = {
    blue: 'border-blue-200 bg-blue-50 text-blue-700',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    amber: 'border-amber-200 bg-amber-50 text-amber-700',
    violet: 'border-violet-200 bg-violet-50 text-violet-700',
  };

  return (
    <div className={`rounded-[24px] border p-5 shadow-sm ${tones[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em]">{label}</p>
      <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-2 text-sm text-slate-600">{hint}</p>}
    </div>
  );
}

function RoleDashboard({ role }) {
  const [loading, setLoading] = useState(role === 'staff');
  const [error, setError] = useState('');
  const [staffData, setStaffData] = useState({
    reports: [],
    populationFiles: [],
    snpPrograms: [],
    cdcs: [],
  });

  useEffect(() => {
    if (role !== 'staff') {
      return;
    }

    let isMounted = true;

    async function loadStaffWorkspace() {
      setLoading(true);
      setError('');

      try {
        const [reportsRes, populationRes, snpRes, cdcRes] = await Promise.all([
          api.get('/reports/'),
          api.get('/population-data/'),
          api.get('/snps/'),
          api.get('/cdcs/'),
        ]);

        if (!isMounted) {
          return;
        }

        setStaffData({
          reports: Array.isArray(reportsRes.data) ? reportsRes.data : [],
          populationFiles: Array.isArray(populationRes.data) ? populationRes.data : [],
          snpPrograms: Array.isArray(snpRes.data) ? snpRes.data : [],
          cdcs: Array.isArray(cdcRes.data) ? cdcRes.data : [],
        });
      } catch (err) {
        if (!isMounted) {
          return;
        }

        console.error('Failed to load staff workspace:', err);
        setError('Some staff dashboard data could not be loaded.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadStaffWorkspace();

    return () => {
      isMounted = false;
    };
  }, [role]);

  const staffOverview = useMemo(() => {
    if (role !== 'staff') {
      return null;
    }

    const reports = staffData.reports || [];
    const populationFiles = staffData.populationFiles || [];
    const snpPrograms = staffData.snpPrograms || [];
    const cdcs = staffData.cdcs || [];

    const processedPopulation = populationFiles.filter(
      (item) => item.status === 'received_by_cswdo'
    );
    const pendingPopulation = populationFiles.filter(
      (item) => item.status === 'sent_to_cswdo'
    );
    const accreditedCdcs = cdcs.filter((item) => item.is_accredited);
    const activeSnps = snpPrograms.filter((item) => item.is_active);

    return {
      submittedReports: reports.length,
      processedPopulationFiles: processedPopulation.length,
      pendingPopulationFiles: pendingPopulation.length,
      activePrograms: activeSnps.length,
      activeCenters: cdcs.length,
      accreditedCenters: accreditedCdcs.length,
      latestReport: reports[0] || null,
      latestPopulationFile: populationFiles[0] || null,
    };
  }, [role, staffData]);

  if (role !== 'staff') {
    return (
      <RoleLayout role={role}>
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-800">Workspace Overview</h2>
            <p className="mt-3 text-gray-600">{roleDescriptions[role] || 'Your account is ready to use.'}</p>
          </div>
          <NotificationHighlights compact />
        </div>
      </RoleLayout>
    );
  }

  return (
    <RoleLayout role={role}>
      <div className="space-y-6">
        <section className="overflow-hidden rounded-[30px] border border-sky-100 bg-[radial-gradient(circle_at_top_left,_rgba(14,116,144,0.16),_transparent_35%),linear-gradient(135deg,_#f8fdff_0%,_#eef7ff_48%,_#f8fafc_100%)] p-7 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-sky-700">CSWDO Staff Workspace</p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900">Office monitoring, report review, and program coordination</h2>
          <p className="mt-3 max-w-3xl text-slate-600">{roleDescriptions[role]}</p>
        </section>

        {error ? (
          <section className="rounded-[24px] border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 shadow-sm">
            {error}
          </section>
        ) : null}

        <section className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
          <DashboardCard
            label="Submitted Reports"
            value={loading ? '...' : staffOverview?.submittedReports ?? 0}
            tone="blue"
            hint="Reports available for staff review"
          />
          <DashboardCard
            label="Processed Population"
            value={loading ? '...' : staffOverview?.processedPopulationFiles ?? 0}
            tone="emerald"
            hint="Files already analyzed by CSWDO"
          />
          <DashboardCard
            label="Pending Population"
            value={loading ? '...' : staffOverview?.pendingPopulationFiles ?? 0}
            tone="amber"
            hint="Files waiting for CSWDO receiving action"
          />
          <DashboardCard
            label="Active SNP"
            value={loading ? '...' : staffOverview?.activePrograms ?? 0}
            tone="violet"
            hint="Barangay SNP programs being monitored"
          />
          <DashboardCard
            label="CDC Centers"
            value={loading ? '...' : staffOverview?.activeCenters ?? 0}
            tone="blue"
            hint="Centers visible to CSWDO staff"
          />
          <DashboardCard
            label="Accredited"
            value={loading ? '...' : staffOverview?.accreditedCenters ?? 0}
            tone="emerald"
            hint="Centers currently accredited"
          />
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-2xl font-semibold text-slate-900">What CSWDO staff can do in this system</h3>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-[20px] border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">Reports Review</p>
                <p className="mt-2 text-sm text-slate-700">Open submitted CDC reports, monitor file history, and review center performance data.</p>
              </div>
              <div className="rounded-[20px] border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">Population Monitoring</p>
                <p className="mt-2 text-sm text-slate-700">View barangay population analytics, pending files from Planning, and the latest CSWDO planning summaries.</p>
              </div>
              <div className="rounded-[20px] border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">Program Coordination</p>
                <p className="mt-2 text-sm text-slate-700">Monitor regular programs and active SNP records so the office can track service coverage by barangay.</p>
              </div>
              <div className="rounded-[20px] border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Case Support</p>
                <p className="mt-2 text-sm text-slate-700">Use special-needs and child-focused program pages to support office follow-up and service planning.</p>
              </div>
            </div>
          </div>

          <div className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-2xl font-semibold text-slate-900">Quick Actions</h3>
            <div className="mt-5 space-y-3">
              <Link to="/staff/reports" className="block rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-4 font-semibold text-slate-800 transition hover:border-sky-300 hover:bg-sky-50">
                Review Submitted Reports
              </Link>
              <Link to="/staff/population-data" className="block rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-4 font-semibold text-slate-800 transition hover:border-sky-300 hover:bg-sky-50">
                Open Population Analytics
              </Link>
              <Link to="/staff/operations" className="block rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-4 font-semibold text-slate-800 transition hover:border-sky-300 hover:bg-sky-50">
                Monitor Program Operations
              </Link>
              <Link to="/staff/special-needs" className="block rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-4 font-semibold text-slate-800 transition hover:border-sky-300 hover:bg-sky-50">
                Access Special Needs Tools
              </Link>
            </div>
          </div>
        </section>

        <NotificationHighlights title="Staff Attention Now" compact />

        <section className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-2xl font-semibold text-slate-900">Latest Activity</h3>
            <div className="mt-5 space-y-4">
              <div className="rounded-[20px] border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Latest Report</p>
                <p className="mt-2 text-lg font-semibold text-slate-900">{staffOverview?.latestReport?.title || 'No report submitted yet'}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {staffOverview?.latestReport
                    ? `Submitted on ${new Date(staffOverview.latestReport.created_at || staffOverview.latestReport.submitted_on || Date.now()).toLocaleDateString()}`
                    : 'Once reports arrive, staff can review them from this workspace.'}
                </p>
              </div>
              <div className="rounded-[20px] border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Latest Population File</p>
                <p className="mt-2 text-lg font-semibold text-slate-900">{staffOverview?.latestPopulationFile?.title || 'No population file available yet'}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {staffOverview?.latestPopulationFile
                    ? `Current status: ${(staffOverview.latestPopulationFile.status || 'submitted').replaceAll('_', ' ')}`
                    : 'Population analytics updates will appear here once Planning forwards a file.'}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-2xl font-semibold text-slate-900">Role Scope</h3>
            <div className="mt-5 space-y-3 text-sm text-slate-700">
              <div className="rounded-[18px] bg-slate-50 px-4 py-3">Staff are office users under CSWDO who assist with review, coordination, and monitoring.</div>
              <div className="rounded-[18px] bg-slate-50 px-4 py-3">Staff can access reports, population analytics, program monitoring, regular programs, and special-needs pages.</div>
              <div className="rounded-[18px] bg-slate-50 px-4 py-3">Staff are not treated as full system administrators, so strategic admin-only setup tasks remain under the Admin account.</div>
              <div className="rounded-[18px] bg-slate-50 px-4 py-3">This keeps the role realistic for a government office setup while still making the account useful day-to-day.</div>
            </div>
          </div>
        </section>
      </div>
    </RoleLayout>
  );
}

export default RoleDashboard;
