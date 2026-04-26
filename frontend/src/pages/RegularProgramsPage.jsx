import React, { useEffect, useMemo, useState } from 'react';
import RoleLayout from '../components/RoleLayout';
import api from '../api';

const weekdayOptions = [
  { value: 0, label: 'Mon' },
  { value: 1, label: 'Tue' },
  { value: 2, label: 'Wed' },
  { value: 3, label: 'Thu' },
  { value: 4, label: 'Fri' },
  { value: 5, label: 'Sat' },
  { value: 6, label: 'Sun' },
];

const scheduleLabels = {
  daily: 'Daily feeding (Mon-Fri)',
  mwf: 'MWF schedule',
  tth: 'TTH schedule',
  custom: 'Custom schedule',
};

const alertClasses = {
  high: 'border-rose-200 bg-rose-50 text-rose-700',
  medium: 'border-amber-200 bg-amber-50 text-amber-700',
  low: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

const normalizeList = (payload) => {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.results)) {
    return payload.results;
  }
  return [];
};

const StatCard = ({ label, value, hint }) => (
  <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</p>
    <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
    <p className="mt-2 text-sm text-slate-600">{hint}</p>
  </div>
);

function RegularProgramsPage() {
  const activeRole = localStorage.getItem('role') || 'staff';
  const [loading, setLoading] = useState(true);
  const [savingProgram, setSavingProgram] = useState(false);
  const [savingDayRecord, setSavingDayRecord] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [warning, setWarning] = useState('');
  const [cdcs, setCdcs] = useState([]);
  const [feedingPrograms, setFeedingPrograms] = useState([]);
  const [monitoring, setMonitoring] = useState(null);
  const [selectedProgramId, setSelectedProgramId] = useState('');

  const [feedingForm, setFeedingForm] = useState({
    title: '120-Day Feeding Program',
    cdc: '',
    budget_allocation: '',
    target_beneficiaries: '',
    start_date: '',
    schedule_type: 'daily',
    custom_schedule_days: [],
    notes: '',
  });

  const [dayRecordForm, setDayRecordForm] = useState({
    feeding_date: '',
    status: 'completed',
    beneficiaries_served: '',
    attendance_count: '',
    meals_served: '',
    notes: '',
  });
  const [seminarData, setSeminarData] = useState({
    seminarTitle: '',
    date: '',
    time: '',
    participants: '',
    topics: '',
  });
  const [healthCheckData, setHealthCheckData] = useState({
    scheduleDate: '',
    childrenCount: '',
    choPresent: false,
    volunteersPresent: false,
    notes: '',
  });

  useEffect(() => {
    let isMounted = true;

    async function loadFeedingData() {
      setLoading(true);
      setError('');
      setWarning('');

      try {
        const assignedQuery = activeRole === 'cdw' ? '?assigned_to_me=true' : '';
        const [cdcResponse, programsResponse, monitoringResponse] = await Promise.allSettled([
          api.get(`/cdcs/${assignedQuery}`),
          api.get('/feeding-programs/'),
          api.get('/feeding-programs/monitoring_summary/'),
        ]);

        if (!isMounted) {
          return;
        }

        if (cdcResponse.status !== 'fulfilled') {
          throw cdcResponse.reason;
        }

        const nextCdcs = normalizeList(cdcResponse.value.data);
        const nextPrograms = programsResponse.status === 'fulfilled'
          ? normalizeList(programsResponse.value.data)
          : [];
        const nextMonitoring = monitoringResponse.status === 'fulfilled'
          ? monitoringResponse.value.data
          : {
              summary: {
                total_programs: nextPrograms.length,
                active_programs: nextPrograms.filter((program) => program.status === 'active').length,
                completed_programs: nextPrograms.filter((program) => program.status === 'completed').length,
                total_completed_days: 0,
                total_remaining_days: 0,
                total_beneficiaries_served: 0,
                total_missed_days: 0,
              },
              programs: nextPrograms,
              watchlist: [],
            };

        setCdcs(nextCdcs);
        setFeedingPrograms(nextPrograms);
        setMonitoring(nextMonitoring);

        if (nextCdcs.length > 0) {
          setFeedingForm((current) => (
            current.cdc ? current : { ...current, cdc: String(nextCdcs[0].id) }
          ));
        }

        setSelectedProgramId((current) => {
          if (current && nextPrograms.some((program) => String(program.id) === String(current))) {
            return current;
          }
          const preferredProgram = nextPrograms.find((program) => program.status === 'active') || nextPrograms[0];
          return preferredProgram ? String(preferredProgram.id) : '';
        });

        if (programsResponse.status !== 'fulfilled' || monitoringResponse.status !== 'fulfilled') {
          setWarning('Feeding program records are temporarily unavailable, but your assigned CDC list is loaded so you can still prepare the form.');
        }
      } catch (loadError) {
        if (!isMounted) {
          return;
        }
        console.error('Failed to load feeding program data', loadError);
        setError('Failed to load feeding program data.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadFeedingData();

    return () => {
      isMounted = false;
    };
  }, [activeRole]);

  const selectedProgram = useMemo(
    () => feedingPrograms.find((program) => String(program.id) === String(selectedProgramId)) || null,
    [feedingPrograms, selectedProgramId]
  );

  const selectedMetrics = selectedProgram?.metrics || null;
  const upcomingDays = useMemo(
    () => (selectedProgram?.feeding_days || []).filter((day) => day.status === 'scheduled').slice(0, 10),
    [selectedProgram]
  );
  const recentDays = useMemo(
    () => [...(selectedProgram?.feeding_days || [])]
      .filter((day) => day.status !== 'scheduled')
      .sort((a, b) => (a.feeding_date < b.feeding_date ? 1 : -1))
      .slice(0, 10),
    [selectedProgram]
  );

  const handleFeedingFormChange = (event) => {
    const { name, value } = event.target;
    setFeedingForm((current) => ({ ...current, [name]: value }));
  };

  const handleCustomDayToggle = (value) => {
    setFeedingForm((current) => {
      const exists = current.custom_schedule_days.includes(value);
      return {
        ...current,
        custom_schedule_days: exists
          ? current.custom_schedule_days.filter((day) => day !== value)
          : [...current.custom_schedule_days, value].sort((a, b) => a - b),
      };
    });
  };

  const handleDayRecordChange = (event) => {
    const { name, value } = event.target;
    setDayRecordForm((current) => ({ ...current, [name]: value }));
  };

  const handleSeminarChange = (event) => {
    const { name, value } = event.target;
    setSeminarData((current) => ({ ...current, [name]: value }));
  };

  const handleHealthCheckChange = (event) => {
    const { name, value, type, checked } = event.target;
    setHealthCheckData((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const refreshPrograms = async () => {
    const [programsResponse, monitoringResponse] = await Promise.all([
      api.get('/feeding-programs/'),
      api.get('/feeding-programs/monitoring_summary/'),
    ]);
    const nextPrograms = normalizeList(programsResponse.data);
    setFeedingPrograms(nextPrograms);
    setMonitoring(monitoringResponse.data);
    if (nextPrograms.length > 0 && !selectedProgramId) {
      setSelectedProgramId(String(nextPrograms[0].id));
    }
  };

  const handleCreateProgram = async (event) => {
    event.preventDefault();
    setSavingProgram(true);
    setError('');
    setSuccessMessage('');

    try {
      const payload = {
        ...feedingForm,
        cdc: Number(feedingForm.cdc),
        budget_allocation: feedingForm.budget_allocation || 0,
        target_beneficiaries: Number(feedingForm.target_beneficiaries || 0),
      };

      if (payload.schedule_type !== 'custom') {
        payload.custom_schedule_days = [];
      }

      const response = await api.post('/feeding-programs/', payload);
      await refreshPrograms();
      setSelectedProgramId(String(response.data.id));
      setSuccessMessage('Feeding program created and scheduled automatically.');
      setDayRecordForm((current) => ({
        ...current,
        feeding_date: response.data.metrics?.next_scheduled_feeding_day || '',
      }));
    } catch (saveError) {
      console.error('Failed to create feeding program', saveError);
      setError(saveError.response?.data?.error || 'Failed to create feeding program.');
    } finally {
      setSavingProgram(false);
    }
  };

  const handleRecordDay = async (event) => {
    event.preventDefault();
    if (!selectedProgram) {
      return;
    }

    setSavingDayRecord(true);
    setError('');
    setSuccessMessage('');

    try {
      await api.post(`/feeding-programs/${selectedProgram.id}/record_day/`, {
        ...dayRecordForm,
        beneficiaries_served: Number(dayRecordForm.beneficiaries_served || 0),
        attendance_count: Number(dayRecordForm.attendance_count || 0),
        meals_served: Number(dayRecordForm.meals_served || 0),
      });
      await refreshPrograms();
      setSuccessMessage('Feeding day recorded successfully.');
    } catch (saveError) {
      console.error('Failed to record feeding day', saveError);
      setError(saveError.response?.data?.error || 'Failed to record feeding day.');
    } finally {
      setSavingDayRecord(false);
    }
  };

  const handleSyncSchedule = async () => {
    if (!selectedProgram) {
      return;
    }

    try {
      await api.post(`/feeding-programs/${selectedProgram.id}/sync_schedule/`);
      await refreshPrograms();
      setSuccessMessage('Schedule synced successfully.');
    } catch (syncError) {
      console.error('Failed to sync feeding schedule', syncError);
      setError(syncError.response?.data?.error || 'Failed to sync feeding schedule.');
    }
  };

  const handleSeminarSubmit = (event) => {
    event.preventDefault();
    setSuccessMessage('Parents seminar schedule saved locally for coordination.');
  };

  const handleHealthCheckSubmit = (event) => {
    event.preventDefault();
    setSuccessMessage('Health check-up schedule saved locally for coordination.');
  };

  return (
    <RoleLayout role={activeRole}>
      <div className="space-y-6">
        <section className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Regular Programs</p>
          <h1 className="mt-3 text-3xl font-bold text-slate-900">Automated Feeding Program Monitoring and Scheduling</h1>
          <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-600">
            Feeding programs now count only actual scheduled feeding days toward the 120-day requirement.
            The system generates the schedule automatically, tracks completed and missed days, estimates the
            completion date, and surfaces alerts before implementation gaps become compliance problems.
          </p>
        </section>

        {error ? (
          <div className="rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-700">{error}</div>
        ) : null}
        {successMessage ? (
          <div className="rounded-[24px] border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-700">{successMessage}</div>
        ) : null}
        {warning ? (
          <div className="rounded-[24px] border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-700">{warning}</div>
        ) : null}

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Programs"
            value={loading ? '...' : monitoring?.summary?.total_programs || 0}
            hint="All feeding programs currently tracked in the system."
          />
          <StatCard
            label="Active Programs"
            value={loading ? '...' : monitoring?.summary?.active_programs || 0}
            hint="Programs actively counting toward the required feeding days."
          />
          <StatCard
            label="Completed Feeding Days"
            value={loading ? '...' : monitoring?.summary?.total_completed_days || 0}
            hint="All completed feeding days recorded across active and completed programs."
          />
          <StatCard
            label="Missed Feeding Days"
            value={loading ? '...' : monitoring?.summary?.total_missed_days || 0}
            hint="Scheduled days that were not delivered and now require follow-up."
          />
        </section>

        <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
            <h2 className="text-2xl font-semibold text-slate-900">Create Feeding Program</h2>
            <p className="mt-2 text-sm text-slate-500">
              Choose the CDC, set the start date and schedule pattern, and the system will generate up to 120 actual feeding days automatically.
            </p>

            <form onSubmit={handleCreateProgram} className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Program Title</label>
                <input
                  type="text"
                  name="title"
                  value={feedingForm.title}
                  onChange={handleFeedingFormChange}
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">CDC</label>
                  <select
                    name="cdc"
                    value={feedingForm.cdc}
                    onChange={handleFeedingFormChange}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                    required
                  >
                    <option value="">Select a CDC</option>
                    {cdcs.map((cdc) => (
                      <option key={cdc.id} value={cdc.id}>
                        {cdc.name} - {cdc.barangay_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Start Date</label>
                  <input
                    type="date"
                    name="start_date"
                    value={feedingForm.start_date}
                    onChange={handleFeedingFormChange}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Budget Allocation</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="budget_allocation"
                    value={feedingForm.budget_allocation}
                    onChange={handleFeedingFormChange}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Target Beneficiaries</label>
                  <input
                    type="number"
                    min="0"
                    name="target_beneficiaries"
                    value={feedingForm.target_beneficiaries}
                    onChange={handleFeedingFormChange}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Schedule Type</label>
                <select
                  name="schedule_type"
                  value={feedingForm.schedule_type}
                  onChange={handleFeedingFormChange}
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                >
                  {Object.entries(scheduleLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              {feedingForm.schedule_type === 'custom' ? (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Custom Feeding Days</label>
                  <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
                    {weekdayOptions.map((option) => {
                      const isSelected = feedingForm.custom_schedule_days.includes(option.value);
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => handleCustomDayToggle(option.value)}
                          className={`rounded-2xl border px-3 py-3 text-sm font-semibold transition ${
                            isSelected
                              ? 'border-sky-500 bg-sky-50 text-sky-700'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Notes</label>
                <textarea
                  name="notes"
                  value={feedingForm.notes}
                  onChange={handleFeedingFormChange}
                  rows="4"
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                  placeholder="Program context, resource limits, menu notes, or implementation remarks"
                />
              </div>

              <button
                type="submit"
                disabled={savingProgram}
                className="w-full rounded-2xl bg-sky-600 px-6 py-3 font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-sky-300"
              >
                {savingProgram ? 'Creating program...' : 'Create Automated Feeding Program'}
              </button>
            </form>
          </div>

          <div className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">Monitoring and Alerts</h2>
                <p className="mt-2 text-sm text-slate-500">
                  High-risk and near-completion programs surface here so the team can act early.
                </p>
              </div>
              <div className="rounded-2xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
                {monitoring?.watchlist?.length || 0} watchlist items
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {loading ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
                  Loading feeding program monitoring...
                </div>
              ) : null}

              {!loading && (monitoring?.watchlist?.length || 0) === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
                  No urgent feeding program alerts right now.
                </div>
              ) : null}

              {(monitoring?.watchlist || []).map((program) => (
                <div key={program.id} className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{program.title}</h3>
                      <p className="text-sm text-slate-600">{program.cdc_name} - {program.barangay_name}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedProgramId(String(program.id))}
                      className="rounded-full bg-sky-100 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-sky-800"
                    >
                      Open
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-white px-3 py-1 font-semibold text-slate-700">
                      {program.completed_feeding_days} completed
                    </span>
                    <span className="rounded-full bg-white px-3 py-1 font-semibold text-slate-700">
                      {program.remaining_feeding_days} remaining
                    </span>
                    <span className="rounded-full bg-white px-3 py-1 font-semibold text-slate-700">
                      {program.missed_feeding_days} missed
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Feeding Program Tracker</h2>
              <p className="mt-2 text-sm text-slate-500">
                Select a program to monitor day counts, attendance, missed schedules, and the projected completion date.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={selectedProgramId}
                onChange={(event) => setSelectedProgramId(event.target.value)}
                className="min-w-[260px] rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
              >
                <option value="">Select a feeding program</option>
                {feedingPrograms.map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.title} - {program.cdc_name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleSyncSchedule}
                disabled={!selectedProgram}
                className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-sky-400 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Sync Schedule
              </button>
            </div>
          </div>

          {!selectedProgram ? (
            <div className="mt-6 rounded-[24px] border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
              Select a feeding program to view progress, schedule, and daily records.
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Completed Days"
                  value={selectedMetrics?.completed_feeding_days || 0}
                  hint="Actual feeding days delivered and recorded."
                />
                <StatCard
                  label="Remaining Days"
                  value={selectedMetrics?.remaining_feeding_days || 0}
                  hint="Scheduled feeding days still needed to reach 120."
                />
                <StatCard
                  label="Completion Date"
                  value={selectedMetrics?.estimated_completion_date || 'TBD'}
                  hint="Projected completion based on the selected schedule."
                />
                <StatCard
                  label="Beneficiaries Served"
                  value={selectedMetrics?.total_beneficiaries_served || 0}
                  hint="Cumulative beneficiaries served across completed feeding days."
                />
              </div>

              <div className="mt-6 grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
                <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
                  <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                    <div>
                      <h3 className="text-xl font-semibold text-slate-900">{selectedProgram.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {selectedProgram.cdc_name} - {selectedProgram.barangay_name}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700">
                      {selectedProgram.status}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-white px-4 py-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Start Date</p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">{selectedProgram.start_date}</p>
                    </div>
                    <div className="rounded-2xl bg-white px-4 py-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Schedule</p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {scheduleLabels[selectedProgram.schedule_type] || selectedProgram.schedule_type}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {selectedProgram.schedule_days_display.join(', ')}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white px-4 py-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Attendance</p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">{selectedMetrics?.total_attendance || 0}</p>
                    </div>
                    <div className="rounded-2xl bg-white px-4 py-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Meals Served</p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">{selectedMetrics?.total_meals_served || 0}</p>
                    </div>
                    <div className="rounded-2xl bg-white px-4 py-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Next Feeding Day</p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">{selectedMetrics?.next_scheduled_feeding_day || 'None scheduled'}</p>
                    </div>
                    <div className="rounded-2xl bg-white px-4 py-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Compliance Status</p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">{selectedMetrics?.compliance_status || 'In Progress'}</p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">Alerts</h4>
                    {(selectedMetrics?.alerts || []).length === 0 ? (
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">
                        No active alerts for this feeding program.
                      </div>
                    ) : (
                      selectedMetrics.alerts.map((alert) => (
                        <div key={`${alert.type}-${alert.message}`} className={`rounded-2xl border px-4 py-4 text-sm ${alertClasses[alert.severity] || alertClasses.low}`}>
                          {alert.message}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
                  <h3 className="text-xl font-semibold text-slate-900">Record Feeding Day</h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Record attendance, beneficiaries served, and whether a scheduled feeding day was completed, missed, or cancelled.
                  </p>

                  <form onSubmit={handleRecordDay} className="mt-5 space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">Feeding Date</label>
                        <input
                          type="date"
                          name="feeding_date"
                          value={dayRecordForm.feeding_date}
                          onChange={handleDayRecordChange}
                          className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">Status</label>
                        <select
                          name="status"
                          value={dayRecordForm.status}
                          onChange={handleDayRecordChange}
                          className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                        >
                          <option value="completed">Completed</option>
                          <option value="missed">Missed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">Beneficiaries Served</label>
                        <input
                          type="number"
                          min="0"
                          name="beneficiaries_served"
                          value={dayRecordForm.beneficiaries_served}
                          onChange={handleDayRecordChange}
                          className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">Attendance Count</label>
                        <input
                          type="number"
                          min="0"
                          name="attendance_count"
                          value={dayRecordForm.attendance_count}
                          onChange={handleDayRecordChange}
                          className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="mb-2 block text-sm font-semibold text-slate-700">Meals Served</label>
                        <input
                          type="number"
                          min="0"
                          name="meals_served"
                          value={dayRecordForm.meals_served}
                          onChange={handleDayRecordChange}
                          className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">Notes</label>
                      <textarea
                        name="notes"
                        value={dayRecordForm.notes}
                        onChange={handleDayRecordChange}
                        rows="3"
                        className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                        placeholder="Reason for missed day, delivery remarks, attendance exceptions, or supply notes"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingDayRecord}
                      className="w-full rounded-2xl bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                    >
                      {savingDayRecord ? 'Saving day record...' : 'Save Feeding Day Record'}
                    </button>
                  </form>
                </div>
              </div>

              <div className="mt-6 grid gap-6 xl:grid-cols-2">
                <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
                  <h3 className="text-xl font-semibold text-slate-900">Upcoming Scheduled Days</h3>
                  <div className="mt-4 space-y-3">
                    {upcomingDays.length === 0 ? (
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">
                        No upcoming scheduled feeding days.
                      </div>
                    ) : (
                      upcomingDays.map((day) => (
                        <div key={`${day.program}-${day.feeding_date}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                          <p className="text-sm font-semibold text-slate-900">{day.feeding_date}</p>
                          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{day.status}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
                  <h3 className="text-xl font-semibold text-slate-900">Recent Feeding Day History</h3>
                  <div className="mt-4 space-y-3">
                    {recentDays.length === 0 ? (
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">
                        No feeding day records have been completed or marked missed yet.
                      </div>
                    ) : (
                      recentDays.map((day) => (
                        <div key={`${day.program}-${day.feeding_date}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{day.feeding_date}</p>
                              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{day.status}</p>
                            </div>
                            <div className="text-right text-xs text-slate-500">
                              <p>Beneficiaries: {day.beneficiaries_served}</p>
                              <p>Attendance: {day.attendance_count}</p>
                              <p>Meals: {day.meals_served}</p>
                            </div>
                          </div>
                          {day.notes ? <p className="mt-2 text-sm text-slate-600">{day.notes}</p> : null}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        <section className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
            <h2 className="text-2xl font-semibold text-slate-900">Parents Seminars Scheduling</h2>
            <p className="mt-2 text-sm text-slate-500">
              Keep seminar coordination visible on the regular programs page while the feeding workflow runs separately.
            </p>

            <form onSubmit={handleSeminarSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Seminar Title</label>
                  <input
                    type="text"
                    name="seminarTitle"
                    value={seminarData.seminarTitle}
                    onChange={handleSeminarChange}
                    placeholder="Child Nutrition and Development"
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Date</label>
                  <input
                    type="date"
                    name="date"
                    value={seminarData.date}
                    onChange={handleSeminarChange}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Time</label>
                  <input
                    type="time"
                    name="time"
                    value={seminarData.time}
                    onChange={handleSeminarChange}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Expected Participants</label>
                  <input
                    type="number"
                    min="0"
                    name="participants"
                    value={seminarData.participants}
                    onChange={handleSeminarChange}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                  />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Topics to Cover</label>
                <textarea
                  name="topics"
                  value={seminarData.topics}
                  onChange={handleSeminarChange}
                  rows="4"
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-2xl bg-sky-600 px-6 py-3 font-semibold text-white transition hover:bg-sky-700"
              >
                Save Seminar Schedule
              </button>
            </form>
          </div>

          <div className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
            <h2 className="text-2xl font-semibold text-slate-900">Health Check-ups</h2>
            <p className="mt-2 text-sm text-slate-500">
              Schedule weighing, health coordination, and CHO support activities alongside regular CDC operations.
            </p>

            <form onSubmit={handleHealthCheckSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Schedule Date</label>
                  <input
                    type="date"
                    name="scheduleDate"
                    value={healthCheckData.scheduleDate}
                    onChange={handleHealthCheckChange}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Number of Children</label>
                  <input
                    type="number"
                    min="0"
                    name="childrenCount"
                    value={healthCheckData.childrenCount}
                    onChange={handleHealthCheckChange}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    name="choPresent"
                    checked={healthCheckData.choPresent}
                    onChange={handleHealthCheckChange}
                  />
                  CHO Present
                </label>
                <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    name="volunteersPresent"
                    checked={healthCheckData.volunteersPresent}
                    onChange={handleHealthCheckChange}
                  />
                  Volunteers Present
                </label>
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Notes</label>
                <textarea
                  name="notes"
                  value={healthCheckData.notes}
                  onChange={handleHealthCheckChange}
                  rows="4"
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-500"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-2xl bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-800"
              >
                Save Health Check-up Schedule
              </button>
            </form>
          </div>
        </section>
      </div>
    </RoleLayout>
  );
}

export default RegularProgramsPage;
