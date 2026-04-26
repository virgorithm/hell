import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';

const normalizeList = (payload) => {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.results)) {
    return payload.results;
  }
  return [];
};

const initialForms = {
  curriculum: {
    school_year: '',
    curriculum_title: '',
    nelf_aligned: false,
    elds_aligned: false,
    play_based: false,
    daily_schedule: '',
    activity_areas_description: '',
    special_needs_adaptations: '',
    parent_shared: false,
    notes: '',
  },
  assessment: {
    child: '',
    assessment_date: '',
    assessment_method: 'observation',
    domain: 'holistic',
    observation_notes: '',
    checklist_result: '',
    portfolio_entry_reference: '',
    follow_up_actions: '',
  },
  schedule: {
    effective_from: '',
    effective_to: '',
    teacher_count: '',
    assistant_count: '',
    trained_adult_count: '',
    two_trained_adults_available: false,
    schedule_lines: '',
    notes: '',
  },
};

const StatCard = ({ label, value, hint }) => (
  <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</p>
    <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
    <p className="mt-2 text-sm text-slate-600">{hint}</p>
  </div>
);

function CDCCurriculumPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [cdcs, setCdcs] = useState([]);
  const [selectedCdcId, setSelectedCdcId] = useState(searchParams.get('cdc') || '');
  const [selectedCdc, setSelectedCdc] = useState(null);
  const [children, setChildren] = useState([]);
  const [staffProfiles, setStaffProfiles] = useState([]);
  const [curriculumPlans, setCurriculumPlans] = useState([]);
  const [assessmentRecords, setAssessmentRecords] = useState([]);
  const [staffSchedules, setStaffSchedules] = useState([]);
  const [forms, setForms] = useState(initialForms);

  const role = typeof window !== 'undefined' ? localStorage.getItem('role') : null;
  const detailHref = selectedCdcId && role === 'admin' ? `/admin/daycare-centers/${selectedCdcId}` : '';

  useEffect(() => {
    let isMounted = true;

    async function loadCdcs() {
      setLoading(true);
      setError('');

      try {
        const assignedQuery = role === 'cdw' ? '?assigned_to_me=true' : '';
        const response = await api.get(`/cdcs/${assignedQuery}`);
        if (!isMounted) {
          return;
        }

        const cdcList = normalizeList(response.data);
        setCdcs(cdcList);
        setSelectedCdcId((current) => {
          if (current && cdcList.some((cdc) => String(cdc.id) === String(current))) {
            return current;
          }
          return cdcList.length ? String(cdcList[0].id) : '';
        });
      } catch (loadError) {
        if (!isMounted) {
          return;
        }
        console.error('Failed to load CDC list for Area V page', loadError);
        setError('Failed to load CDC list.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadCdcs();

    return () => {
      isMounted = false;
    };
  }, [role]);

  useEffect(() => {
    if (!selectedCdcId) {
      setSelectedCdc(null);
      setChildren([]);
      setStaffProfiles([]);
      setCurriculumPlans([]);
      setAssessmentRecords([]);
      setStaffSchedules([]);
      return;
    }

    let isMounted = true;

    async function loadCdcAreaVData() {
      setLoading(true);
      setError('');

      try {
        const [
          cdcResponse,
          childrenResponse,
          staffProfilesResponse,
          curriculumResponse,
          assessmentsResponse,
          schedulesResponse,
        ] = await Promise.all([
          api.get(`/cdcs/${selectedCdcId}/`),
          api.get(`/children/?cdc=${selectedCdcId}`),
          api.get(`/staff-profiles/?cdc=${selectedCdcId}`),
          api.get(`/curriculum-plans/?cdc=${selectedCdcId}`),
          api.get(`/child-assessment-records/?cdc=${selectedCdcId}`),
          api.get(`/staff-schedules/?cdc=${selectedCdcId}`),
        ]);

        if (!isMounted) {
          return;
        }

        setSelectedCdc(cdcResponse.data);
        setChildren(normalizeList(childrenResponse.data));
        setStaffProfiles(normalizeList(staffProfilesResponse.data));
        setCurriculumPlans(normalizeList(curriculumResponse.data));
        setAssessmentRecords(normalizeList(assessmentsResponse.data));
        setStaffSchedules(normalizeList(schedulesResponse.data));
      } catch (loadError) {
        if (!isMounted) {
          return;
        }
        console.error('Failed to load Area V data', loadError);
        setError('Failed to load Area V records for the selected CDC.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadCdcAreaVData();

    return () => {
      isMounted = false;
    };
  }, [selectedCdcId]);

  useEffect(() => {
    if (!selectedCdcId) {
      return;
    }
    setSearchParams({ cdc: selectedCdcId });
  }, [selectedCdcId, setSearchParams]);

  const curriculumSnapshot = selectedCdc?.curriculum_snapshot || {};
  const latestCurriculumPlan = selectedCdc?.latest_curriculum_plan || null;
  const latestAssessmentRecord = selectedCdc?.latest_child_assessment_record || null;
  const latestStaffSchedule = selectedCdc?.latest_staff_schedule || null;

  const staffingHints = useMemo(() => {
    const activeProfiles = staffProfiles.filter((profile) => profile.employment_status === 'active');
    return {
      teachers: activeProfiles.filter((profile) => profile.is_primary_caregiver).length,
      assistants: activeProfiles.filter((profile) => profile.role_type === 'assistant').length,
      trainedAdults: activeProfiles.filter((profile) => profile.first_aid_certified).length,
    };
  }, [staffProfiles]);

  const handleFormChange = (section, event) => {
    const { name, value, type, checked } = event.target;
    setForms((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [name]: type === 'checkbox' ? checked : value,
      },
    }));
  };

  const refreshAreaVData = async () => {
    if (!selectedCdcId) {
      return;
    }

    const [cdcResponse, curriculumResponse, assessmentsResponse, schedulesResponse] = await Promise.all([
      api.get(`/cdcs/${selectedCdcId}/`),
      api.get(`/curriculum-plans/?cdc=${selectedCdcId}`),
      api.get(`/child-assessment-records/?cdc=${selectedCdcId}`),
      api.get(`/staff-schedules/?cdc=${selectedCdcId}`),
    ]);

    setSelectedCdc(cdcResponse.data);
    setCurriculumPlans(normalizeList(curriculumResponse.data));
    setAssessmentRecords(normalizeList(assessmentsResponse.data));
    setStaffSchedules(normalizeList(schedulesResponse.data));
  };

  const submitForm = async (section, endpoint, payloadBuilder) => {
    setSavingKey(section);
    setError('');
    setSuccessMessage('');

    try {
      await api.post(endpoint, payloadBuilder(forms[section]));
      setSuccessMessage('Area V record saved successfully.');
      setForms((current) => ({
        ...current,
        [section]: initialForms[section],
      }));
      await refreshAreaVData();
    } catch (saveError) {
      console.error(`Failed to save ${section} Area V record`, saveError);
      setError(saveError.response?.data?.error || 'Failed to save Area V record.');
    } finally {
      setSavingKey('');
    }
  };

  if (loading && !selectedCdc && !cdcs.length) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-[#0f4b94]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Area V Workspace</p>
            <h1 className="mt-3 text-3xl font-bold text-slate-900">Curriculum, Instruction, and Assessment</h1>
            <p className="mt-3 max-w-4xl text-slate-600">
              Capture the written curriculum plan, authentic child assessment evidence, and current staffing schedule used for Area V benchmark scoring.
            </p>
          </div>
          {detailHref ? (
            <Link
              to={detailHref}
              className="inline-flex items-center justify-center rounded-2xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Open CDC Detail
            </Link>
          ) : null}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
          <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
            <label className="block text-sm font-semibold text-slate-700">Select CDC</label>
            <select
              value={selectedCdcId}
              onChange={(event) => setSelectedCdcId(event.target.value)}
              className="mt-3 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-700"
            >
              {cdcs.length === 0 ? <option value="">No CDC available</option> : null}
              {cdcs.map((cdc) => (
                <option key={cdc.id} value={cdc.id}>
                  {cdc.name} - {cdc.barangay_name}
                </option>
              ))}
            </select>
          </div>
          <div className="rounded-[24px] border border-sky-100 bg-sky-50 p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-sky-700">Current CDC</p>
            <p className="mt-3 text-lg font-bold text-slate-900">{selectedCdc?.name || 'No CDC selected'}</p>
            <p className="mt-2 text-sm text-slate-600">
              {selectedCdc?.barangay_name || 'Choose a center to start recording Area V evidence.'}
            </p>
          </div>
        </div>

        {successMessage ? <p className="mt-4 text-sm font-semibold text-emerald-700">{successMessage}</p> : null}
        {error ? <p className="mt-4 text-sm font-semibold text-rose-700">{error}</p> : null}
      </section>

      {selectedCdc ? (
        <>
          <section className="rounded-[28px] border border-sky-100 bg-[linear-gradient(135deg,_#f8fdff_0%,_#eef7ff_48%,_#f8fafc_100%)] p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <StatCard
                label="Area V Readiness"
                value={`${Number(curriculumSnapshot.readiness_score || 0).toFixed(0)}%`}
                hint="Based on written curriculum, assessment evidence, schedule, ratios, and trained adults."
              />
              <StatCard
                label="Curriculum Plans"
                value={selectedCdc.curriculum_plans_count || 0}
                hint="Recorded written curriculum plans for this CDC."
              />
              <StatCard
                label="Assessments"
                value={selectedCdc.child_assessment_records_count || 0}
                hint="Authentic child assessment records currently stored."
              />
              <StatCard
                label="Assessment Coverage"
                value={`${Number(curriculumSnapshot.assessment_coverage || 0).toFixed(0)}%`}
                hint="Children with at least one linked assessment record."
              />
              <StatCard
                label="Ratio Status"
                value={curriculumSnapshot.ratio_compliant ? 'Compliant' : 'Needs support'}
                hint={`Teachers ${curriculumSnapshot.teacher_count || 0}, assistants ${curriculumSnapshot.assistant_count || 0}.`}
              />
            </div>
          </section>

          <section className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
            <div className="grid gap-6 xl:grid-cols-3">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  submitForm('curriculum', '/curriculum-plans/', (form) => ({
                    ...form,
                    cdc: Number(selectedCdcId),
                  }));
                }}
                className="rounded-3xl border border-slate-200 bg-slate-50 p-5"
              >
                <p className="text-lg font-semibold text-slate-900">Curriculum Plan</p>
                <div className="mt-4 grid gap-4">
                  <input
                    type="text"
                    name="school_year"
                    value={forms.curriculum.school_year}
                    onChange={(event) => handleFormChange('curriculum', event)}
                    placeholder="School year, e.g. 2026-2027"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                    required
                  />
                  <input
                    type="text"
                    name="curriculum_title"
                    value={forms.curriculum.curriculum_title}
                    onChange={(event) => handleFormChange('curriculum', event)}
                    placeholder="Curriculum plan title"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <label className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      name="nelf_aligned"
                      checked={forms.curriculum.nelf_aligned}
                      onChange={(event) => handleFormChange('curriculum', event)}
                    />
                    NELF aligned
                  </label>
                  <label className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      name="elds_aligned"
                      checked={forms.curriculum.elds_aligned}
                      onChange={(event) => handleFormChange('curriculum', event)}
                    />
                    ELDS aligned
                  </label>
                  <label className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      name="play_based"
                      checked={forms.curriculum.play_based}
                      onChange={(event) => handleFormChange('curriculum', event)}
                    />
                    Play-based implementation confirmed
                  </label>
                  <label className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      name="parent_shared"
                      checked={forms.curriculum.parent_shared}
                      onChange={(event) => handleFormChange('curriculum', event)}
                    />
                    Shared with parents or guardians
                  </label>
                  <textarea
                    name="daily_schedule"
                    rows="4"
                    value={forms.curriculum.daily_schedule}
                    onChange={(event) => handleFormChange('curriculum', event)}
                    placeholder="Daily schedule summary"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <textarea
                    name="activity_areas_description"
                    rows="4"
                    value={forms.curriculum.activity_areas_description}
                    onChange={(event) => handleFormChange('curriculum', event)}
                    placeholder="Learning and play activity areas"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <textarea
                    name="special_needs_adaptations"
                    rows="4"
                    value={forms.curriculum.special_needs_adaptations}
                    onChange={(event) => handleFormChange('curriculum', event)}
                    placeholder="Special-needs adaptations or inclusive supports"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <textarea
                    name="notes"
                    rows="3"
                    value={forms.curriculum.notes}
                    onChange={(event) => handleFormChange('curriculum', event)}
                    placeholder="Additional Area V notes"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <button
                    type="submit"
                    disabled={savingKey === 'curriculum'}
                    className="rounded-2xl bg-[#0f4b94] px-4 py-3 font-semibold text-white disabled:opacity-60"
                  >
                    {savingKey === 'curriculum' ? 'Saving...' : 'Save Curriculum Plan'}
                  </button>
                </div>
              </form>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  submitForm('assessment', '/child-assessment-records/', (form) => ({
                    ...form,
                    cdc: Number(selectedCdcId),
                    child: form.child ? Number(form.child) : null,
                  }));
                }}
                className="rounded-3xl border border-slate-200 bg-slate-50 p-5"
              >
                <p className="text-lg font-semibold text-slate-900">Child Assessment</p>
                <div className="mt-4 grid gap-4">
                  <select
                    name="child"
                    value={forms.assessment.child}
                    onChange={(event) => handleFormChange('assessment', event)}
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  >
                    <option value="">Center-wide or unlinked assessment</option>
                    {children.map((child) => (
                      <option key={child.id} value={child.id}>
                        {child.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    name="assessment_date"
                    value={forms.assessment.assessment_date}
                    onChange={(event) => handleFormChange('assessment', event)}
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <select
                    name="assessment_method"
                    value={forms.assessment.assessment_method}
                    onChange={(event) => handleFormChange('assessment', event)}
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  >
                    <option value="observation">Observation</option>
                    <option value="checklist">Checklist</option>
                    <option value="portfolio">Portfolio</option>
                    <option value="conference">Parent conference</option>
                    <option value="screening">Developmental screening</option>
                    <option value="other">Other</option>
                  </select>
                  <select
                    name="domain"
                    value={forms.assessment.domain}
                    onChange={(event) => handleFormChange('assessment', event)}
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  >
                    <option value="holistic">Holistic development</option>
                    <option value="physical">Physical development</option>
                    <option value="cognitive">Cognitive development</option>
                    <option value="language">Language and literacy</option>
                    <option value="socio_emotional">Socio-emotional development</option>
                    <option value="self_help">Self-help and independence</option>
                    <option value="creative">Creative expression</option>
                    <option value="other">Other</option>
                  </select>
                  <textarea
                    name="observation_notes"
                    rows="4"
                    value={forms.assessment.observation_notes}
                    onChange={(event) => handleFormChange('assessment', event)}
                    placeholder="Observation notes"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <input
                    type="text"
                    name="checklist_result"
                    value={forms.assessment.checklist_result}
                    onChange={(event) => handleFormChange('assessment', event)}
                    placeholder="Checklist result or milestone summary"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <input
                    type="text"
                    name="portfolio_entry_reference"
                    value={forms.assessment.portfolio_entry_reference}
                    onChange={(event) => handleFormChange('assessment', event)}
                    placeholder="Portfolio entry reference"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <textarea
                    name="follow_up_actions"
                    rows="4"
                    value={forms.assessment.follow_up_actions}
                    onChange={(event) => handleFormChange('assessment', event)}
                    placeholder="Follow-up actions or parent sharing notes"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <button
                    type="submit"
                    disabled={savingKey === 'assessment'}
                    className="rounded-2xl bg-[#0f4b94] px-4 py-3 font-semibold text-white disabled:opacity-60"
                  >
                    {savingKey === 'assessment' ? 'Saving...' : 'Save Assessment Record'}
                  </button>
                </div>
              </form>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  submitForm('schedule', '/staff-schedules/', (form) => ({
                    cdc: Number(selectedCdcId),
                    effective_from: form.effective_from,
                    effective_to: form.effective_to || null,
                    teacher_count: Number(form.teacher_count || 0),
                    assistant_count: Number(form.assistant_count || 0),
                    trained_adult_count: Number(form.trained_adult_count || 0),
                    two_trained_adults_available: form.two_trained_adults_available,
                    schedule_payload: form.schedule_lines
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean),
                    notes: form.notes,
                  }));
                }}
                className="rounded-3xl border border-slate-200 bg-slate-50 p-5"
              >
                <p className="text-lg font-semibold text-slate-900">Staff Schedule</p>
                <p className="mt-2 text-sm text-slate-600">
                  Suggested from Area IV roster: {staffingHints.teachers} teachers, {staffingHints.assistants} assistants, {staffingHints.trainedAdults} trained adults.
                </p>
                <div className="mt-4 grid gap-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <input
                      type="date"
                      name="effective_from"
                      value={forms.schedule.effective_from}
                      onChange={(event) => handleFormChange('schedule', event)}
                      className="rounded-2xl border border-slate-300 px-4 py-3"
                      required
                    />
                    <input
                      type="date"
                      name="effective_to"
                      value={forms.schedule.effective_to}
                      onChange={(event) => handleFormChange('schedule', event)}
                      className="rounded-2xl border border-slate-300 px-4 py-3"
                    />
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    <input
                      type="number"
                      min="0"
                      name="teacher_count"
                      value={forms.schedule.teacher_count}
                      onChange={(event) => handleFormChange('schedule', event)}
                      placeholder="Teacher count"
                      className="rounded-2xl border border-slate-300 px-4 py-3"
                    />
                    <input
                      type="number"
                      min="0"
                      name="assistant_count"
                      value={forms.schedule.assistant_count}
                      onChange={(event) => handleFormChange('schedule', event)}
                      placeholder="Assistant count"
                      className="rounded-2xl border border-slate-300 px-4 py-3"
                    />
                    <input
                      type="number"
                      min="0"
                      name="trained_adult_count"
                      value={forms.schedule.trained_adult_count}
                      onChange={(event) => handleFormChange('schedule', event)}
                      placeholder="Trained adults"
                      className="rounded-2xl border border-slate-300 px-4 py-3"
                    />
                  </div>
                  <label className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      name="two_trained_adults_available"
                      checked={forms.schedule.two_trained_adults_available}
                      onChange={(event) => handleFormChange('schedule', event)}
                    />
                    Two trained adults are available for the current schedule
                  </label>
                  <textarea
                    name="schedule_lines"
                    rows="6"
                    value={forms.schedule.schedule_lines}
                    onChange={(event) => handleFormChange('schedule', event)}
                    placeholder="One schedule line per row, e.g. 8:00-8:30 arrival and free play"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <textarea
                    name="notes"
                    rows="4"
                    value={forms.schedule.notes}
                    onChange={(event) => handleFormChange('schedule', event)}
                    placeholder="Schedule notes or staffing assumptions"
                    className="rounded-2xl border border-slate-300 px-4 py-3"
                  />
                  <button
                    type="submit"
                    disabled={savingKey === 'schedule'}
                    className="rounded-2xl bg-[#0f4b94] px-4 py-3 font-semibold text-white disabled:opacity-60"
                  >
                    {savingKey === 'schedule' ? 'Saving...' : 'Save Staff Schedule'}
                  </button>
                </div>
              </form>
            </div>
          </section>

          <section className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
            <div className="grid gap-6 xl:grid-cols-3">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-lg font-semibold text-slate-900">Recent Curriculum Plans</p>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                    {curriculumPlans.length} records
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {curriculumPlans.length ? curriculumPlans.slice(0, 6).map((plan) => (
                    <div key={plan.id} className="rounded-2xl bg-white px-4 py-3">
                      <p className="font-semibold text-slate-900">{plan.curriculum_title || plan.school_year}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {plan.school_year} | NELF: {plan.nelf_aligned ? 'Yes' : 'No'} | ELDS: {plan.elds_aligned ? 'Yes' : 'No'}
                      </p>
                    </div>
                  )) : (
                    <p className="text-sm text-slate-600">No curriculum plans have been recorded yet.</p>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-lg font-semibold text-slate-900">Recent Assessments</p>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                    {assessmentRecords.length} records
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {assessmentRecords.length ? assessmentRecords.slice(0, 6).map((record) => (
                    <div key={record.id} className="rounded-2xl bg-white px-4 py-3">
                      <p className="font-semibold text-slate-900">{record.child_name || 'Center-wide assessment'}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {record.assessment_method.replaceAll('_', ' ')} | {record.domain.replaceAll('_', ' ')} | {record.assessment_date}
                      </p>
                    </div>
                  )) : (
                    <p className="text-sm text-slate-600">No child assessment records have been recorded yet.</p>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-lg font-semibold text-slate-900">Recent Staff Schedules</p>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                    {staffSchedules.length} records
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {staffSchedules.length ? staffSchedules.slice(0, 6).map((schedule) => (
                    <div key={schedule.id} className="rounded-2xl bg-white px-4 py-3">
                      <p className="font-semibold text-slate-900">{schedule.effective_from}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        Teachers: {schedule.teacher_count} | Assistants: {schedule.assistant_count} | Trained adults: {schedule.trained_adult_count}
                      </p>
                    </div>
                  )) : (
                    <p className="text-sm text-slate-600">No staff schedules have been recorded yet.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 p-5">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-amber-800">Missing Area V Items</p>
              {curriculumSnapshot.missing_items?.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {curriculumSnapshot.missing_items.map((item) => (
                    <span key={item} className="rounded-full border border-amber-300 bg-white px-3 py-1 text-sm text-amber-900">
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-amber-900">This CDC currently has the core Area V evidence tracked in the system.</p>
              )}
            </div>

            <div className="mt-6 grid gap-4 xl:grid-cols-3">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Latest Curriculum Plan</p>
                <p className="mt-3 text-lg font-bold text-slate-900">{latestCurriculumPlan?.curriculum_title || latestCurriculumPlan?.school_year || 'Not recorded'}</p>
                <p className="mt-2 text-sm text-slate-600">
                  {latestCurriculumPlan
                    ? `${latestCurriculumPlan.school_year} | Play-based: ${latestCurriculumPlan.play_based ? 'Yes' : 'No'}`
                    : 'No written curriculum plan has been saved yet.'}
                </p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Latest Assessment</p>
                <p className="mt-3 text-lg font-bold text-slate-900">{latestAssessmentRecord?.child_name || 'Not recorded'}</p>
                <p className="mt-2 text-sm text-slate-600">
                  {latestAssessmentRecord
                    ? `${latestAssessmentRecord.assessment_method.replaceAll('_', ' ')} | ${latestAssessmentRecord.domain.replaceAll('_', ' ')}`
                    : 'No authentic child assessment has been saved yet.'}
                </p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Latest Schedule</p>
                <p className="mt-3 text-lg font-bold text-slate-900">{latestStaffSchedule?.effective_from || 'Not recorded'}</p>
                <p className="mt-2 text-sm text-slate-600">
                  {latestStaffSchedule
                    ? `Two trained adults: ${latestStaffSchedule.two_trained_adults_available ? 'Yes' : 'No'}`
                    : 'No current staff schedule has been saved yet.'}
                </p>
              </div>
            </div>
          </section>
        </>
      ) : (
        <section className="rounded-[28px] border border-white/80 bg-white/90 p-8 text-center shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <h2 className="text-2xl font-bold text-slate-900">No CDC Available</h2>
          <p className="mt-3 text-slate-600">
            Area V records can be added after at least one CDC is available for your account.
          </p>
        </section>
      )}
    </div>
  );
}

export default CDCCurriculumPage;
