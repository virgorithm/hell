import React, { useEffect, useMemo, useState } from 'react';
import RoleLayout from '../components/RoleLayout';
import api from '../api';
import ReportCardsPanel from '../components/ReportCardsPanel';
import ReminderPanel from '../components/ReminderPanel';
import ActivityLogPanel from '../components/ActivityLogPanel';
import { Link } from 'react-router-dom';
import { quarterlyReportCards } from '../data/quarterlyReportDefinitions';

function CDWReportsCenter() {
  const [reports, setReports] = useState([]);
  const [activeReportId, setActiveReportId] = useState(null);
  const [activities, setActivities] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    report_type: '',
    status: '',
    quarter: '',
    year: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadReports() {
      setLoading(true);
      setError('');

      try {
        const params = Object.fromEntries(
          Object.entries(filters).filter(([, value]) => value !== '')
        );
        const response = await api.get('/reports/', { params });
        if (!isMounted) {
          return;
        }

        const nextReports = Array.isArray(response.data) ? response.data : [];
        setReports(nextReports);
        setActiveReportId(nextReports[0]?.id ?? null);
      } catch (err) {
        if (!isMounted) {
          return;
        }

        console.log(err);
        setError('Failed to load submitted report files.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadReports();

    return () => {
      isMounted = false;
    };
  }, [filters]);

  useEffect(() => {
    let isMounted = true;

    async function loadWorkspacePanels() {
      try {
        const [reminderRes, activityRes] = await Promise.all([
          api.get('/reminders/'),
          api.get('/activity-logs/', { params: { limit: 6 } }),
        ]);

        if (!isMounted) {
          return;
        }

        setReminders(reminderRes.data.reminders || []);
        setActivities(Array.isArray(activityRes.data) ? activityRes.data : []);
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load report center panels:', err);
        }
      }
    }

    loadWorkspacePanels();

    return () => {
      isMounted = false;
    };
  }, []);

  const countsByType = useMemo(() => {
    return reports.reduce((accumulator, report) => {
      const key = report.report_type || 'unknown';
      accumulator[key] = (accumulator[key] || 0) + 1;
      return accumulator;
    }, {});
  }, [reports]);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({
      ...current,
      [name]: value,
    }));
  };

  return (
    <RoleLayout role="cdw">
      <div className="space-y-6">
        <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Reports Center</p>
          <h1 className="mt-3 text-3xl font-bold text-slate-900">CDC Reports for CSWDO</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            All quarterly CDW report forms are grouped here as clickable cards. Open a form, fill in the quarter details, and the system will generate a CSWDO-ready report file automatically after submission.
          </p>
        </section>

        <div className="grid gap-6 xl:grid-cols-2">
          <ReminderPanel
            title="My Deadline Reminders"
            reminders={reminders}
            emptyMessage="No reminders are blocking your report center right now."
          />
          <ActivityLogPanel
            title="My Report Activity"
            activities={activities}
            emptyMessage="Your report actions will appear here after drafts and submissions."
          />
        </div>

        <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Report Forms</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">Quarterly report cards</h2>
            </div>
            <div className="rounded-2xl bg-sky-50 px-4 py-2 text-sm font-semibold text-[#0f4b94]">
              {quarterlyReportCards.length} forms
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {quarterlyReportCards.map((card) => (
              <Link
                key={card.id}
                to={card.route}
                className="relative overflow-hidden rounded-[24px] border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-lg"
              >
                <div className={`absolute inset-x-0 top-0 h-24 bg-gradient-to-r ${card.tone}`} />
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-white/90">{card.title}</p>
                    <h3 className="mt-2 text-xl font-semibold text-white">{card.heading}</h3>
                  </div>
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 text-sm font-bold text-white">
                    {card.badge}
                  </div>
                </div>

                <div className="relative mt-20 space-y-3">
                  <p className="text-sm leading-6 text-slate-600">{card.description}</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {countsByType[card.id] || 0} submitted files
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      Click to open form
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">History Filters</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">Search your submitted files</h2>
            </div>
            <button
              type="button"
              onClick={() => setFilters({ search: '', report_type: '', status: '', quarter: '', year: '' })}
              className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Clear Filters
            </button>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <input
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Search title or CDC"
              className="rounded-2xl border border-slate-300 bg-white px-4 py-3"
            />
            <select name="report_type" value={filters.report_type} onChange={handleFilterChange} className="rounded-2xl border border-slate-300 bg-white px-4 py-3">
              <option value="">All report types</option>
              <option value="form6">Form 6</option>
              <option value="form7">Form 7</option>
              {quarterlyReportCards.map((card) => (
                <option key={card.id} value={card.id}>{card.heading}</option>
              ))}
            </select>
            <select name="status" value={filters.status} onChange={handleFilterChange} className="rounded-2xl border border-slate-300 bg-white px-4 py-3">
              <option value="">All statuses</option>
              <option value="complete">Complete</option>
              <option value="incomplete">Incomplete</option>
              <option value="on_time">On Time</option>
              <option value="late">Late</option>
            </select>
            <select name="quarter" value={filters.quarter} onChange={handleFilterChange} className="rounded-2xl border border-slate-300 bg-white px-4 py-3">
              <option value="">All quarters</option>
              <option value="1">Q1</option>
              <option value="2">Q2</option>
              <option value="3">Q3</option>
              <option value="4">Q4</option>
            </select>
            <input
              type="number"
              name="year"
              value={filters.year}
              onChange={handleFilterChange}
              placeholder="Year"
              min="2020"
              className="rounded-2xl border border-slate-300 bg-white px-4 py-3"
            />
          </div>
        </section>

        {error ? (
          <section className="rounded-[26px] border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.25)]">
            {error}
          </section>
        ) : null}

        {!loading ? (
          <ReportCardsPanel
            title="Submitted Files History"
            description="Every quarterly report already passed to CSWDO can be opened here with both the generated HTML record and PDF download."
            reports={reports}
            activeReportId={activeReportId}
            onSelect={setActiveReportId}
            emptyMessage="No report files have been submitted yet."
            countLabel="files"
          />
        ) : (
          <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 text-sm text-slate-500 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
            Loading report files...
          </section>
        )}
      </div>
    </RoleLayout>
  );
}

export default CDWReportsCenter;
