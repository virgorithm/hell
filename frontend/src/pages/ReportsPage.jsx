import React, { useEffect, useState } from 'react';
import api from '../api';
import PerformanceTable from '../components/PerformanceTable';
import ReportCardsPanel from '../components/ReportCardsPanel';
import ActivityLogPanel from '../components/ActivityLogPanel';

function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [activeReportId, setActiveReportId] = useState(null);
  const [cdcs, setCdcs] = useState([]);
  const [barangays, setBarangays] = useState([]);
  const [activities, setActivities] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    report_type: '',
    status: '',
    cdc: '',
    barangay: '',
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
        setError('Failed to load submitted reports.');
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

    async function loadMetadata() {
      try {
        const [cdcRes, barangayRes, activityRes] = await Promise.all([
          api.get('/cdcs/'),
          api.get('/barangays/'),
          api.get('/activity-logs/', { params: { limit: 8 } }),
        ]);

        if (!isMounted) {
          return;
        }

        setCdcs(Array.isArray(cdcRes.data) ? cdcRes.data : []);
        setBarangays(Array.isArray(barangayRes.data) ? barangayRes.data : []);
        setActivities(Array.isArray(activityRes.data) ? activityRes.data : []);
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load report metadata:', err);
        }
      }
    }

    loadMetadata();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      report_type: '',
      status: '',
      cdc: '',
      barangay: '',
      quarter: '',
      year: '',
    });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Reports</p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">Submitted CDC and CDW Reports</h1>
        <p className="mt-3 text-slate-600">
          Review the reports submitted to CSWDO, including the new quarterly CDW forms that are automatically converted into downloadable file records on submission.
        </p>
      </section>

      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Search and Filter</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">Find the right report faster</h2>
          </div>
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Clear Filters
          </button>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <input
            name="search"
            value={filters.search}
            onChange={handleFilterChange}
            placeholder="Search title, CDC, barangay, user"
            className="rounded-2xl border border-slate-300 bg-white px-4 py-3"
          />
          <select name="report_type" value={filters.report_type} onChange={handleFilterChange} className="rounded-2xl border border-slate-300 bg-white px-4 py-3">
            <option value="">All report types</option>
            <option value="form6">Form 6</option>
            <option value="form7">Form 7</option>
            <option value="eccd_checklist">ECCD Checklist</option>
            <option value="child_profile">Child Profile</option>
            <option value="health_nutrition">Health and Nutrition</option>
            <option value="activities">Activities</option>
            <option value="parent_community">Parent and Community</option>
            <option value="cdw_accomplishment">CDW Accomplishment</option>
            <option value="facility_status">Facility Status</option>
          </select>
          <select name="status" value={filters.status} onChange={handleFilterChange} className="rounded-2xl border border-slate-300 bg-white px-4 py-3">
            <option value="">All statuses</option>
            <option value="complete">Complete</option>
            <option value="incomplete">Incomplete</option>
            <option value="on_time">On Time</option>
            <option value="late">Late</option>
          </select>
          <select name="barangay" value={filters.barangay} onChange={handleFilterChange} className="rounded-2xl border border-slate-300 bg-white px-4 py-3">
            <option value="">All barangays</option>
            {barangays.map((barangay) => (
              <option key={barangay.id} value={barangay.id}>{barangay.name}</option>
            ))}
          </select>
          <select name="cdc" value={filters.cdc} onChange={handleFilterChange} className="rounded-2xl border border-slate-300 bg-white px-4 py-3">
            <option value="">All CDCs</option>
            {cdcs.map((cdc) => (
              <option key={cdc.id} value={cdc.id}>{cdc.name}</option>
            ))}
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
          title="Submission History"
          description="Each card below is a submitted report received by CSWDO, including generated quarterly report HTML files and PDF downloads."
          reports={reports}
          activeReportId={activeReportId}
          onSelect={setActiveReportId}
          emptyMessage="No submitted reports have been saved yet."
          countLabel="files"
        />
      ) : (
        <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 text-sm text-slate-500 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          Loading submitted report history...
        </section>
      )}

      <ActivityLogPanel
        title="Report Activity Log"
        activities={activities}
        emptyMessage="No report activity has been recorded yet."
      />

      <section className="rounded-[26px] border border-white/80 bg-white/90 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <h2 className="mb-2 text-2xl font-semibold text-[#0f4b94]">CDC Performance Table</h2>
        <p className="mb-4 text-sm text-slate-500">This remains available for performance-based review alongside the submitted report history.</p>
        <PerformanceTable />
      </section>
    </div>
  );
}

export default ReportsPage;
