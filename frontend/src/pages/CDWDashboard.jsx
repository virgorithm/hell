import React from 'react';
import { Link } from 'react-router-dom';
import RoleLayout from '../components/RoleLayout';
import NotificationHighlights from '../components/NotificationHighlights';

function CDWDashboard() {
  return (
    <RoleLayout role="cdw">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-semibold text-slate-900">Child Development Worker Workspace</h2>
          <p className="mt-3 text-slate-600">
            This workspace is focused on day-to-day CDW responsibilities: submitting required forms, requesting accreditation for the assigned center,
            recording regular programs, and handling special-needs assessments.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-[20px] bg-blue-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Role</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">CDW</p>
            </div>
            <div className="rounded-[20px] bg-emerald-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Main Work</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">Reporting</p>
            </div>
            <div className="rounded-[20px] bg-amber-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">Access</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">Assigned CDC</p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <Link
              to="/cdw/reports"
              className="inline-block w-full rounded-[18px] bg-blue-600 px-6 py-3 text-center font-semibold text-white transition hover:bg-blue-700"
            >
              Open Reports Center
            </Link>
            <Link
              to="/cdw/accreditation"
              className="inline-block w-full rounded-[18px] border border-blue-200 bg-blue-50 px-6 py-3 text-center font-semibold text-blue-900 transition hover:bg-blue-100"
            >
              Request Accreditation
            </Link>
            <Link
              to="/cdw/regular-programs"
              className="inline-block w-full rounded-[18px] border border-emerald-200 bg-emerald-50 px-6 py-3 text-center font-semibold text-emerald-900 transition hover:bg-emerald-100"
            >
              Regular Programs
            </Link>
            <Link
              to="/cdw/special-needs"
              className="inline-block w-full rounded-[18px] border border-violet-200 bg-violet-50 px-6 py-3 text-center font-semibold text-violet-900 transition hover:bg-violet-100"
            >
              Special Needs Assessment
            </Link>
          </div>
        </div>

        <div className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-semibold text-slate-900">What CDW can do</h2>
          <div className="mt-4 space-y-3 text-sm text-slate-700">
            <div className="rounded-[18px] bg-slate-50 px-4 py-3">Submit the quarterly ECCD, enrollment, health, activity, parent, accomplishment, and facility reports through the Reports Center.</div>
            <div className="rounded-[18px] bg-slate-50 px-4 py-3">View the history of generated report files already submitted to CSWDO.</div>
            <div className="rounded-[18px] bg-slate-50 px-4 py-3">Request accreditation review for the assigned center.</div>
            <div className="rounded-[18px] bg-slate-50 px-4 py-3">Record regular program activities and complete special-needs assessment forms.</div>
          </div>

          <h3 className="mt-6 text-lg font-semibold text-slate-900">What CDW cannot do</h3>
          <div className="mt-3 space-y-3 text-sm text-slate-700">
            <div className="rounded-[18px] bg-rose-50 px-4 py-3">Cannot manage citywide population analytics.</div>
            <div className="rounded-[18px] bg-rose-50 px-4 py-3">Cannot accredit centers directly.</div>
            <div className="rounded-[18px] bg-rose-50 px-4 py-3">Cannot manage CSWDO office records or admin-only setup.</div>
          </div>
        </div>
      </div>

      <NotificationHighlights title="My Priority Alerts" compact />
    </RoleLayout>
  );
}

export default CDWDashboard;
