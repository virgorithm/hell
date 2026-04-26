import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import RoleLayout from '../components/RoleLayout';
import ReportCardsPanel from '../components/ReportCardsPanel';
import DraftsPanel from '../components/DraftsPanel';
import api from '../api';
import { buildInitialFields, quarterlyReportDefinitions } from '../data/quarterlyReportDefinitions';

function getCurrentQuarter() {
  return Math.floor(new Date().getMonth() / 3) + 1;
}

function getQuarterDueDate(quarter, year) {
  const numericQuarter = Number(quarter);
  const numericYear = Number(year);
  const dueMonth = numericQuarter * 3 + 1;
  if (dueMonth > 12) {
    return new Date(numericYear + 1, 0, 15);
  }
  return new Date(numericYear, dueMonth - 1, 15);
}

function QuarterlyReportFormPage() {
  const { reportType } = useParams();
  const definition = quarterlyReportDefinitions[reportType];
  const [availableCdcs, setAvailableCdcs] = useState([]);
  const [selectedCdcId, setSelectedCdcId] = useState('');
  const [reports, setReports] = useState([]);
  const [activeReportId, setActiveReportId] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [activeDraftId, setActiveDraftId] = useState(null);
  const [quarter, setQuarter] = useState(String(getCurrentQuarter()));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [fields, setFields] = useState(() => (definition ? buildInitialFields(definition) : {}));
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [loadError, setLoadError] = useState('');

  const cdwName = typeof window !== 'undefined' ? localStorage.getItem('username') || 'Assigned CDW' : 'Assigned CDW';

  useEffect(() => {
    if (!definition) {
      return undefined;
    }

    setFields(buildInitialFields(definition));
  }, [definition]);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      if (!definition) {
        return;
      }

      try {
        const [cdcRes, reportRes, draftRes] = await Promise.all([
          api.get('/cdcs/'),
          api.get('/reports/'),
          api.get('/report-drafts/', {
            params: {
              report_type: definition.id,
            },
          }),
        ]);

        if (!isMounted) {
          return;
        }

        const selectedBarangayId = localStorage.getItem('selected_barangay_id');
        const allCdcs = Array.isArray(cdcRes.data) ? cdcRes.data : [];
        const filteredCdcs = selectedBarangayId
          ? allCdcs.filter((cdc) => String(cdc.barangay) === String(selectedBarangayId))
          : allCdcs;
        const nextReports = Array.isArray(reportRes.data)
          ? reportRes.data.filter((report) => report.report_type === definition.id)
          : [];

        setAvailableCdcs(filteredCdcs);
        setReports(nextReports);
        setActiveReportId(nextReports[0]?.id ?? null);
        setDrafts(Array.isArray(draftRes.data) ? draftRes.data : []);

        if (filteredCdcs[0]) {
          setSelectedCdcId(String(filteredCdcs[0].id));
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }

        console.error(error);
        setLoadError('Failed to load assigned CDCs or quarterly report history.');
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [definition]);

  const selectedCdc = useMemo(
    () => availableCdcs.find((cdc) => String(cdc.id) === String(selectedCdcId)) || null,
    [availableCdcs, selectedCdcId],
  );

  const reportingPeriod = `Q${quarter} ${year}`;

  if (!definition) {
    return (
      <RoleLayout role="cdw">
        <div className="rounded-[26px] border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          Unknown quarterly report type.
        </div>
      </RoleLayout>
    );
  }

  const refreshReportHistory = async () => {
    const response = await api.get('/reports/');
    const nextReports = Array.isArray(response.data)
      ? response.data.filter((report) => report.report_type === definition.id)
      : [];
    setReports(nextReports);
    setActiveReportId(nextReports[0]?.id ?? null);
  };

  const refreshDraftHistory = async () => {
    const response = await api.get('/report-drafts/', {
      params: {
        report_type: definition.id,
      },
    });
    const nextDrafts = Array.isArray(response.data) ? response.data : [];
    setDrafts(nextDrafts);
    return nextDrafts;
  };

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setFields((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setFields(buildInitialFields(definition));
    setQuarter(String(getCurrentQuarter()));
    setYear(String(new Date().getFullYear()));
    setActiveDraftId(null);
  };

  const handleSaveDraft = async () => {
    if (!selectedCdc) {
      setStatusMessage('Please select the CDC for this draft.');
      return;
    }

    try {
      const response = await api.post('/report-drafts/', {
        cdc: Number(selectedCdc.id),
        report_type: definition.id,
        title: `${definition.heading} Draft - ${selectedCdc.name} - ${reportingPeriod}`,
        quarter: Number(quarter),
        year: Number(year),
        payload: {
          selectedCdcId,
          fields,
        },
      });
      setActiveDraftId(response.data.id);
      await refreshDraftHistory();
      setStatusMessage('Draft saved successfully.');
    } catch (error) {
      console.error(error.response?.data || error);
      setStatusMessage('Failed to save this draft. Please try again.');
    }
  };

  const handleLoadDraft = (draft) => {
    setActiveDraftId(draft.id);
    setSelectedCdcId(String(draft.cdc));
    setQuarter(String(draft.quarter));
    setYear(String(draft.year));
    setFields(draft.payload?.fields || buildInitialFields(definition));
    setStatusMessage('Draft loaded into the form.');
  };

  const handleDeleteDraft = async (draftId) => {
    try {
      await api.delete(`/report-drafts/${draftId}/`);
      await refreshDraftHistory();
      if (activeDraftId === draftId) {
        setActiveDraftId(null);
      }
      setStatusMessage('Draft deleted successfully.');
    } catch (error) {
      console.error(error.response?.data || error);
      setStatusMessage('Failed to delete the selected draft.');
    }
  };

  const buildSummary = () => {
    switch (definition.id) {
      case 'eccd_checklist':
        return `${fields.total_children_assessed || 0} children were assessed. ${fields.number_with_delay || 0} were flagged with developmental delay and ${fields.number_normal || 0} were within normal range.`;
      case 'child_profile':
        return `${fields.total_enrolled || 0} children are enrolled, with ${fields.new_enrollees || 0} new enrollees and ${fields.dropouts || 0} dropouts for ${reportingPeriod}.`;
      case 'health_nutrition':
        return `${fields.children_weighed || 0} children were weighed and ${fields.children_measured || 0} were measured during ${reportingPeriod}.`;
      case 'activities':
        return `Quarterly classroom activities, materials used, and implementation challenges were summarized for ${reportingPeriod}.`;
      case 'parent_community':
        return `Parent meetings and community support activities for ${reportingPeriod} were documented in this submission.`;
      case 'cdw_accomplishment':
        return `CDW accomplishments, trainings, issues, and recommendations for ${reportingPeriod} were submitted to CSWDO.`;
      case 'facility_status':
        return `Facility, sanitation, safety, and material status for ${selectedCdc?.name || 'the assigned center'} were documented for ${reportingPeriod}.`;
      default:
        return `${definition.heading} submitted for ${reportingPeriod}.`;
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedCdc) {
      setStatusMessage('Please select the CDC for this submission.');
      return;
    }

    setSaving(true);
    setStatusMessage('');

    try {
      await api.post('/reports/', {
        cdc: Number(selectedCdc.id),
        report_type: definition.id,
        title: `${definition.heading} - ${selectedCdc.name} - ${reportingPeriod}`,
        summary: buildSummary(),
        quarter: Number(quarter),
        year: Number(year),
        is_complete: true,
        is_on_time: true,
        payload: {
          schema_version: 1,
          report_meta: {
            center_name: selectedCdc.name,
            barangay_name: selectedCdc.barangay_name,
            cdw_name: cdwName,
            reporting_period: reportingPeriod,
          },
          fields,
        },
      });

      await refreshReportHistory();
      if (activeDraftId) {
        await api.delete(`/report-drafts/${activeDraftId}/`);
        setActiveDraftId(null);
      }
      await refreshDraftHistory();
      setStatusMessage('Quarterly report submitted successfully. A downloadable CSWDO file was generated automatically.');
      resetForm();
    } catch (error) {
      console.error(error.response?.data || error);
      setStatusMessage('Failed to submit this quarterly report. Please review the form and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleLayout role="cdw">
      <div className="mx-auto max-w-6xl space-y-6">
        <DraftsPanel
          title={`${definition.heading} Drafts`}
          drafts={drafts}
          activeDraftId={activeDraftId}
          emptyMessage="Save a draft any time before submitting this quarterly form."
          onLoad={handleLoadDraft}
          onDelete={handleDeleteDraft}
        />

        <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <Link to="/cdw/reports" className="text-sm font-semibold text-[#0f4b94] hover:text-[#0b3b76]">
                Back to Reports Center
              </Link>
              <p className="mt-4 text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Quarterly CDW Report</p>
              <h1 className="mt-3 text-3xl font-bold text-slate-900">{definition.heading}</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
                {definition.description} Once submitted, this form is automatically converted into both an HTML record and a downloadable PDF file for CSWDO receiving and download history.
              </p>
            </div>

            <div className="rounded-3xl border border-sky-100 bg-sky-50 px-5 py-4">
              <p className="text-xs uppercase tracking-[0.2em] text-sky-700">Reporting Period</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{reportingPeriod}</p>
              <p className="mt-2 text-sm text-slate-600">File-ready submission for CSWDO records.</p>
              <p className="mt-2 text-sm font-medium text-amber-700">
                Due by {getQuarterDueDate(quarter, year).toLocaleDateString()}
              </p>
            </div>
          </div>
        </section>

        {loadError ? (
          <section className="rounded-[26px] border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.25)]">
            {loadError}
          </section>
        ) : null}

        {statusMessage ? (
          <section className={`rounded-[26px] p-5 text-sm shadow-[0_24px_70px_-40px_rgba(15,23,42,0.25)] ${statusMessage.includes('successfully') ? 'border border-emerald-200 bg-emerald-50 text-emerald-700' : 'border border-rose-200 bg-rose-50 text-rose-700'}`}>
            {statusMessage}
          </section>
        ) : null}

        <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-3xl border border-blue-100 bg-blue-50 p-5">
              <label className="block text-sm font-semibold text-slate-700">Assigned CDC for this submission</label>
              <select
                value={selectedCdcId}
                onChange={(event) => setSelectedCdcId(event.target.value)}
                className="mt-3 w-full rounded-2xl border border-blue-200 bg-white px-4 py-3"
              >
                <option value="">Select CDC</option>
                {availableCdcs.map((cdc) => (
                  <option key={cdc.id} value={cdc.id}>
                    {cdc.name} - {cdc.barangay_name}
                  </option>
                ))}
              </select>
              <p className="mt-3 text-xs text-slate-600">
                The selected center, barangay, and your CDW name will be stamped into the generated report file.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Quarter</label>
                  <select value={quarter} onChange={(event) => setQuarter(event.target.value)} className="mt-3 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3">
                    <option value="1">Q1</option>
                    <option value="2">Q2</option>
                    <option value="3">Q3</option>
                    <option value="4">Q4</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Year</label>
                  <input
                    type="number"
                    value={year}
                    onChange={(event) => setYear(event.target.value)}
                    className="mt-3 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3"
                    min="2020"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-4">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Center Name</p>
              <p className="mt-3 text-lg font-bold text-slate-900">{selectedCdc?.name || 'Select CDC'}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Barangay</p>
              <p className="mt-3 text-lg font-bold text-slate-900">{selectedCdc?.barangay_name || 'Select CDC'}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">CDW Name</p>
              <p className="mt-3 text-lg font-bold text-slate-900">{cdwName}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Generated Output</p>
              <p className="mt-3 text-lg font-bold text-slate-900">HTML Report File</p>
              <p className="mt-2 text-sm text-slate-600">PDF is generated alongside the HTML record.</p>
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-6">
          {definition.sections.map((section) => (
            <section key={section.title} className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
              <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">{section.title}</p>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {section.fields.map((field) => (
                  <div key={field.key} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
                    <label className="block text-sm font-semibold text-slate-700">{field.label}</label>
                    {field.type === 'textarea' ? (
                      <textarea
                        name={field.key}
                        value={fields[field.key] || ''}
                        onChange={handleFieldChange}
                        placeholder={field.placeholder || field.label}
                        rows="4"
                        className="mt-3 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3"
                      ></textarea>
                    ) : (
                      <input
                        type={field.type === 'number' ? 'number' : 'text'}
                        name={field.key}
                        value={fields[field.key] || ''}
                        onChange={handleFieldChange}
                        placeholder={field.placeholder || field.label}
                        className="mt-3 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3"
                        min={field.type === 'number' ? '0' : undefined}
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}

          <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Submit to CSWDO</p>
                <p className="mt-2 text-sm text-slate-600">
                  Submitting now will save the structured quarterly report and generate both HTML and PDF report files automatically for CSWDO receiving.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="rounded-2xl bg-amber-500 px-5 py-3 font-semibold text-white transition hover:bg-amber-600"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-2xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Clear Form
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-2xl bg-[#0f4b94] px-5 py-3 font-semibold text-white transition hover:bg-[#0b3b76] disabled:opacity-60"
                >
                  {saving ? 'Submitting...' : 'Submit Quarterly Report'}
                </button>
              </div>
            </div>
          </section>
        </form>

        <ReportCardsPanel
          title="Submitted File History"
          description="Every quarterly report you submit here is converted into a downloadable file for CSWDO records."
          reports={reports}
          activeReportId={activeReportId}
          onSelect={setActiveReportId}
          emptyMessage="No quarterly report files have been submitted for this form yet."
          countLabel="files"
        />
      </div>
    </RoleLayout>
  );
}

export default QuarterlyReportFormPage;
