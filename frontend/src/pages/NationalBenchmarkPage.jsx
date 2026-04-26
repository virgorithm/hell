import React, { useEffect, useMemo, useState } from 'react';
import api from '../api';

const statusClasses = {
  meets: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  near: 'border-amber-200 bg-amber-50 text-amber-800',
  below: 'border-rose-200 bg-rose-50 text-rose-800',
  attention: 'border-amber-200 bg-amber-50 text-amber-800',
  critical: 'border-rose-200 bg-rose-50 text-rose-800',
  no_data: 'border-slate-200 bg-slate-50 text-slate-700',
  data_needed: 'border-slate-200 bg-slate-50 text-slate-700',
};

const formatPercent = (value) => `${Number(value || 0).toFixed(1)}%`;

const OverviewCard = ({ label, value, hint, tone = 'default' }) => {
  const toneClass =
    tone === 'good'
      ? 'border-emerald-200 bg-emerald-50'
      : tone === 'alert'
        ? 'border-rose-200 bg-rose-50'
        : 'border-slate-200 bg-white';

  return (
    <div className={`rounded-3xl border p-5 shadow-sm ${toneClass}`}>
      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
      <p className="mt-2 text-sm text-slate-600">{hint}</p>
    </div>
  );
};

const NationalBenchmarkPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let isMounted = true;

    async function loadBenchmarks() {
      setLoading(true);
      setError('');

      try {
        const response = await api.get('/benchmarks/');
        if (!isMounted) return;
        setData(response.data);
      } catch (requestError) {
        if (!isMounted) return;
        console.error('Failed to load national benchmark comparison', requestError);
        setError('Failed to load national benchmark comparison.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadBenchmarks();

    return () => {
      isMounted = false;
    };
  }, []);

  const rows = useMemo(() => {
    const items = data?.barangay_comparison || [];
    if (filter === 'meets') return items.filter((item) => item.status_code === 'meets');
    if (filter === 'attention') return items.filter((item) => item.status_code === 'attention');
    if (filter === 'critical') return items.filter((item) => item.status_code === 'critical');
    if (filter === 'no_data') return items.filter((item) => item.status_code === 'no_data');
    return items;
  }, [data, filter]);

  if (loading) {
    return (
      <div className="flex h-52 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-sky-600" />
      </div>
    );
  }

  if (error || !data) {
    return <p className="text-sm text-rose-600">{error || 'Unable to load national benchmark comparison.'}</p>;
  }

  const standardReference = data.national_standard_reference || {};
  const overview = data.overview || {};
  const areaSummary = data.area_summary || [];

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">National Benchmark</p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">National-to-Barangay Standards Comparison</h1>
        <p className="mt-3 max-w-4xl text-slate-600">
          This benchmark is now based on the ECCD Council&apos;s national standards document for center-based early childhood programs, not a generic placeholder scorecard.
        </p>
        <div className="mt-5 rounded-[24px] border border-indigo-100 bg-indigo-50 p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-indigo-700">Source Basis</p>
          <p className="mt-2 text-lg font-bold text-slate-900">{standardReference.title}</p>
          <p className="mt-2 text-sm text-slate-600">
            {standardReference.issuing_body} • Approved {standardReference.approval_date}
          </p>
        </div>
      </section>

      <section className="rounded-[28px] border border-sky-100 bg-[linear-gradient(135deg,_#f8fdff_0%,_#eef7ff_48%,_#f8fafc_100%)] p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <OverviewCard
            label="CDC Assessed"
            value={overview.total_cdcs_assessed || 0}
            hint="Centers currently scored against measurable ECCD standards."
          />
          <OverviewCard
            label="Average CDC Compliance"
            value={formatPercent(overview.average_cdc_compliance)}
            hint="Average compliance based on standards that the current system can measure directly."
          />
          <OverviewCard
            label="Barangays Meeting Standard"
            value={overview.barangays_meeting_all_standards || 0}
            hint="Barangays whose average CDC compliance is currently in the meets-standard range."
            tone="good"
          />
          <OverviewCard
            label="Barangays Needing Attention"
            value={overview.barangays_needing_attention || 0}
            hint="Barangays whose CDC compliance averages still need intervention or stronger documentation."
            tone="alert"
          />
          <OverviewCard
            label="Weakest System Area"
            value={overview.weakest_system_area?.label || 'No data'}
            hint={overview.weakest_system_area ? `Average score ${overview.weakest_system_area.average_score}%` : 'System-wide weakest area will appear here.'}
            tone="alert"
          />
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-2">
          <div className="rounded-[24px] border border-slate-200 bg-white p-5">
            <p className="text-xs uppercase tracking-[0.22em] text-emerald-700">Top Barangay</p>
            <h2 className="mt-3 text-2xl font-bold text-slate-900">{overview.top_barangay?.barangay_name || 'No data yet'}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {overview.top_barangay
                ? `${formatPercent(overview.top_barangay.average_compliance)} average compliance across ${overview.top_barangay.total_cdcs} CDCs.`
                : 'Top-performing barangay will appear once benchmark data is available.'}
            </p>
          </div>
          <div className="rounded-[24px] border border-slate-200 bg-white p-5">
            <p className="text-xs uppercase tracking-[0.22em] text-rose-700">Most At Risk Barangay</p>
            <h2 className="mt-3 text-2xl font-bold text-slate-900">{overview.most_at_risk_barangay?.barangay_name || 'No data yet'}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {overview.most_at_risk_barangay
                ? `${overview.most_at_risk_barangay.status}. Weakest area: ${overview.most_at_risk_barangay.weakest_area?.label || 'Not available'}.`
                : 'Most at-risk barangay will appear once benchmark data is available.'}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <h2 className="text-2xl font-semibold text-[#0f4b94]">National Standard Areas</h2>
        <p className="mt-2 text-sm text-slate-500">
          Each area below comes directly from the ECCD standards document. Scores only apply where your system currently stores enough evidence to measure compliance.
        </p>

        <div className="mt-6 grid gap-4 xl:grid-cols-2">
          {(standardReference.areas || []).map((area) => {
            const summary = areaSummary.find((item) => item.key === area.key);
            return (
              <div key={area.key} className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-slate-900">{area.label}</p>
                    <p className="mt-1 text-sm text-slate-500">PDF pages {area.pdf_pages}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[summary?.average_score == null ? 'data_needed' : summary.average_score >= 80 ? 'meets' : summary.average_score >= 60 ? 'near' : 'below']}`}>
                    {summary?.average_score == null ? 'Data needed' : `${summary.average_score}%`}
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-600">{area.description}</p>
                <p className="mt-3 text-sm text-slate-700">
                  Measurable indicators in system: <span className="font-semibold">{area.measurable_indicator_count}</span>
                </p>
                {area.data_gap_note ? (
                  <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    {area.data_gap_note}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-[#0f4b94]">Barangay Compliance Comparison</h2>
            <p className="mt-2 text-sm text-slate-500">
              Barangay results are aggregated from the CDCs registered under each barangay.
            </p>
          </div>
          <label className="text-sm text-slate-600">
            <span className="mb-1 block font-medium">Filter barangays</span>
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-sky-400"
            >
              <option value="all">All barangays</option>
              <option value="meets">Meets benchmark</option>
              <option value="attention">Needs attention</option>
              <option value="critical">Critical</option>
              <option value="no_data">No CDC data</option>
            </select>
          </label>
        </div>

        <div className="mt-6 space-y-5">
          {rows.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">
              No barangays match the current filter.
            </div>
          ) : null}

          {rows.map((row, index) => (
            <article key={row.barangay_name} className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-white">
                      Rank {index + 1}
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[row.status_code] || statusClasses.no_data}`}>
                      {row.status}
                    </span>
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-slate-900">{row.barangay_name}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {row.total_cdcs} CDCs linked to this barangay, with {formatPercent(row.average_compliance)} average measurable compliance and {formatPercent(row.average_data_coverage)} current standards coverage in the system.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[360px]">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Average Compliance</p>
                    <p className="mt-2 text-lg font-bold text-slate-900">{formatPercent(row.average_compliance)}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Compliant CDCs</p>
                    <p className="mt-2 text-lg font-bold text-slate-900">{row.compliant_cdcs}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">At-Risk CDCs</p>
                    <p className="mt-2 text-lg font-bold text-slate-900">{row.at_risk_cdcs}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Data Coverage</p>
                    <p className="mt-2 text-lg font-bold text-slate-900">{formatPercent(row.average_data_coverage)}</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <h4 className="text-lg font-semibold text-slate-900">Barangay Reading</h4>
                  <div className="mt-4 space-y-3 text-sm text-slate-700">
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                      Strongest area: <span className="font-semibold">{row.strongest_area?.label || 'Not enough data'}</span>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                      Weakest area: <span className="font-semibold">{row.weakest_area?.label || 'Not enough data'}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <h4 className="text-lg font-semibold text-slate-900">Area Scores</h4>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {(row.area_details || []).map((area) => (
                      <div key={`${row.barangay_name}-${area.key}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-slate-900">{area.label}</p>
                          <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusClasses[area.status] || statusClasses.no_data}`}>
                            {area.score == null ? 'Data needed' : `${area.score}%`}
                          </span>
                        </div>
                        <p className="mt-2 text-xs uppercase tracking-[0.16em] text-slate-500">Pages {area.pdf_pages}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <h4 className="text-lg font-semibold text-slate-900">CDC Compliance Under This Barangay</h4>
                <div className="mt-4 grid gap-4 xl:grid-cols-2">
                  {(row.cdc_details || []).map((cdc) => (
                    <div key={cdc.cdc_id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-sky-700">CDC Compliance Link</p>
                          <h5 className="mt-2 text-xl font-bold text-slate-900">{cdc.cdc_name}</h5>
                          <p className="mt-2 text-sm text-slate-600">
                            Enrollment {cdc.current_enrollment} / {cdc.effective_capacity} effective capacity
                          </p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[cdc.compliance_status] || statusClasses.no_data}`}>
                          {formatPercent(cdc.overall_compliance)}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Recognition Status</p>
                          <p className="mt-2 text-base font-semibold text-slate-900">{cdc.recognition_status}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Data Coverage</p>
                          <p className="mt-2 text-base font-semibold text-slate-900">{formatPercent(cdc.data_coverage)}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">On-Time Reports</p>
                          <p className="mt-2 text-base font-semibold text-slate-900">{cdc.report_on_time}%</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Complete Reports</p>
                          <p className="mt-2 text-base font-semibold text-slate-900">{cdc.report_completeness}%</p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <p className="text-sm font-semibold text-slate-900">Weakest measured area</p>
                        <p className="mt-1 text-sm text-slate-600">{cdc.weakest_area?.label || 'Not enough measurable data yet'}</p>
                      </div>

                      {cdc.data_gap_areas?.length ? (
                        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                          Data still needed for: {cdc.data_gap_areas.join(', ')}
                        </div>
                      ) : null}
                    </div>
                  ))}

                  {row.cdc_details?.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500 xl:col-span-2">
                      No CDC records are registered for this barangay yet.
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

export default NationalBenchmarkPage;
