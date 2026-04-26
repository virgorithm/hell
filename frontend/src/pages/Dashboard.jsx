import React, { useEffect, useState } from 'react';
import api from '../api';
import SummaryCards from '../components/SummaryCards';
import HeatmapMap from '../components/HeatmapMap';
import PerformanceTable from '../components/PerformanceTable';
import Charts from '../components/Charts';
import NotificationHighlights from '../components/NotificationHighlights';
import ReminderPanel from '../components/ReminderPanel';
import ActivityLogPanel from '../components/ActivityLogPanel';
import { Link } from 'react-router-dom';

function Dashboard() {
  const [summary, setSummary] = useState({
    totalCdcs: 0,
    totalChildren: 0,
    totalBarangays: 0,
    avgPerformance: 0,
    pendingReports: 0,
    activeDrafts: 0,
    unreadNotifications: 0,
    reminders: [],
    recentActivity: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('access');
    const headers = token
      ? { Authorization: `Bearer ${token}` }
      : {};

    Promise.all([
      api.get('/dashboard/', { headers }),
      api.get('/performance/', { headers }),
    ])
      .then(([summaryRes, performanceRes]) => {
        const performanceRows = performanceRes.data || [];
        const averageScore = performanceRows.length
          ? performanceRows.reduce((sum, row) => sum + Number(row.overall_score || 0), 0) / performanceRows.length
          : 0;

        setSummary({
          totalCdcs: summaryRes.data.total_cdcs || 0,
          totalChildren: summaryRes.data.total_enrollment || 0,
          totalBarangays: summaryRes.data.total_barangays || 0,
          avgPerformance: averageScore,
          pendingReports: summaryRes.data.pending_reports_count || 0,
          activeDrafts: summaryRes.data.active_drafts_count || 0,
          unreadNotifications: summaryRes.data.unread_notifications_count || 0,
          reminders: summaryRes.data.reminders || [],
          recentActivity: summaryRes.data.recent_activity || [],
        });
      })
      .catch((err) => {
        console.log(err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div style={{ scrollBehavior: 'smooth' }}>
      <section id="overview" className="scroll-mt-28">
            <div className="grid gap-6 xl:grid-cols-[1.6fr_0.9fr]">
              <div className="overflow-hidden rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
                <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Main Dashboard</p>
                <h1 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
                  Geospatial Decision Support for Daycare Planning
                </h1>
                <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">
                  Monitor daycare demand, capacity, and service performance using one planning-focused admin workspace inspired by your reference design.
                </p>

                <div className="mt-6 grid gap-4 md:grid-cols-3">
                  <div className="rounded-3xl border border-sky-100 bg-sky-50 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-[#0f4b94]">Children Served</p>
                    <p className="mt-3 text-4xl font-bold text-slate-900">{loading ? '...' : summary.totalChildren}</p>
                  </div>
                  <div className="rounded-3xl border border-amber-100 bg-amber-50 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-amber-700">Coverage Areas</p>
                    <p className="mt-3 text-4xl font-bold text-slate-900">{loading ? '...' : summary.totalBarangays}</p>
                  </div>
                  <div className="rounded-3xl border border-rose-100 bg-rose-50 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-rose-700">Avg Performance</p>
                    <p className="mt-3 text-4xl font-bold text-slate-900">
                      {loading ? '...' : `${Number(summary.avgPerformance || 0).toFixed(1)}%`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4">
                <div className="rounded-[26px] border border-white/80 bg-white/90 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
                  <h2 className="text-xl font-semibold text-[#0f4b94]">Performance Comparison</h2>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                      <span className="font-medium text-slate-600">Daycare Coverage</span>
                      <span className="font-bold text-[#0f4b94]">{loading ? '...' : `${summary.totalBarangays} areas`}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                      <span className="font-medium text-slate-600">Total Centers</span>
                      <span className="font-bold text-amber-600">{loading ? '...' : summary.totalCdcs}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                      <span className="font-medium text-slate-600">Service Trend</span>
                      <span className="font-bold text-emerald-600">Needs Monitoring</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-[26px] border border-white/80 bg-white/90 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
                  <h2 className="text-xl font-semibold text-[#0f4b94]">Priority Action List</h2>
                  <ol className="mt-4 space-y-3 text-sm text-slate-700">
                    <li className="rounded-2xl bg-slate-50 px-4 py-3">1. Review underserved barangays with low capacity coverage.</li>
                    <li className="rounded-2xl bg-slate-50 px-4 py-3">2. Compare center performance before reallocating staff.</li>
                    <li className="rounded-2xl bg-slate-50 px-4 py-3">3. Monitor enrollment growth trends for planning decisions.</li>
                  </ol>
                </div>
              </div>
            </div>
      </section>

      <div className="mt-6">
        <SummaryCards data={summary} loading={loading} />
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-[24px] border border-amber-100 bg-amber-50 p-5 shadow-[0_18px_50px_-35px_rgba(15,23,42,0.3)]">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-amber-700">Pending Reports</p>
          <p className="mt-4 text-4xl font-bold text-slate-900">{loading ? '...' : summary.pendingReports}</p>
          <p className="mt-2 text-sm text-slate-600">Expected report files still missing or overdue.</p>
        </div>
        <div className="rounded-[24px] border border-blue-100 bg-blue-50 p-5 shadow-[0_18px_50px_-35px_rgba(15,23,42,0.3)]">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#0f4b94]">Saved Drafts</p>
          <p className="mt-4 text-4xl font-bold text-slate-900">{loading ? '...' : summary.activeDrafts}</p>
          <p className="mt-2 text-sm text-slate-600">Draft submissions that can still be resumed.</p>
        </div>
        <div className="rounded-[24px] border border-emerald-100 bg-emerald-50 p-5 shadow-[0_18px_50px_-35px_rgba(15,23,42,0.3)]">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-emerald-700">Unread Notices</p>
          <p className="mt-4 text-4xl font-bold text-slate-900">{loading ? '...' : summary.unreadNotifications}</p>
          <p className="mt-2 text-sm text-slate-600">Notifications that still need admin attention.</p>
        </div>
      </section>

      <div className="mt-6">
        <NotificationHighlights title="Admin Attention Now" compact />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <ReminderPanel
          title="Deadline Reminders"
          reminders={summary.reminders}
          emptyMessage="No deadline reminders need attention right now."
        />
        <ActivityLogPanel
          title="Activity Log"
          activities={summary.recentActivity}
          emptyMessage="No recent dashboard activity yet."
        />
      </div>

      <section id="heatmap" className="mt-6 scroll-mt-28 rounded-[26px] border border-white/80 bg-white/90 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="mb-1 text-2xl font-semibold text-[#0f4b94]">Daycare Coverage Heatmap</h2>
                <p className="text-sm text-slate-500">Map service distribution and identify capacity gaps across communities.</p>
              </div>
              <Link
                to="/admin/coverage-map"
                className="inline-flex items-center justify-center rounded-2xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Open Full Map
              </Link>
            </div>
            <HeatmapMap expandHref="/admin/coverage-map" />
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <section id="charts" className="scroll-mt-28 rounded-[26px] border border-white/80 bg-white/90 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <div className="mb-4">
            <h2 className="text-2xl font-semibold text-[#0f4b94]">Capacity and Performance Analysis</h2>
            <p className="mt-1 text-sm text-slate-500">Compare current performance patterns and long-view trends.</p>
          </div>
          <Charts />
        </section>

        <section className="rounded-[26px] border border-white/80 bg-white/90 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <h2 className="text-2xl font-semibold text-[#0f4b94]">Recommendations</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-700">
            <li className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3">Prioritize new slots where enrollment pressure exceeds available capacity.</li>
            <li className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3">Review teacher assignment for centers with weak performance indicators.</li>
            <li className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3">Use heatmap clusters to guide future daycare planning decisions.</li>
          </ul>
        </section>
      </div>

      <section id="performance" className="mt-6 scroll-mt-28 rounded-[26px] border border-white/80 bg-white/90 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <h2 className="mb-2 text-2xl font-semibold text-[#0f4b94]">CDC Performance Table</h2>
        <p className="mb-4 text-sm text-slate-500">Review overall score and rating for each child development center.</p>
        <PerformanceTable />
      </section>
    </div>
  );
}

export default Dashboard;
