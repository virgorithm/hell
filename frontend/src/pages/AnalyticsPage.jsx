import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Charts from '../components/Charts';
import BenchmarkComparison from '../components/BenchmarkComparison';
import PredictionChart from '../components/PredictionChart';
import api from '../api';

const severityClasses = {
  high: 'border-rose-200 bg-rose-50 text-rose-800',
  medium: 'border-amber-200 bg-amber-50 text-amber-800',
  low: 'border-slate-200 bg-slate-50 text-slate-700',
};

const riskClasses = {
  high: 'border-rose-200 bg-rose-50 text-rose-800',
  medium: 'border-amber-200 bg-amber-50 text-amber-800',
  low: 'border-emerald-200 bg-emerald-50 text-emerald-800',
};

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  maximumFractionDigits: 0,
});

function AnalyticsPage() {
  const [monitoring, setMonitoring] = useState(null);
  const [loadingMonitoring, setLoadingMonitoring] = useState(true);
  const [monitoringError, setMonitoringError] = useState('');
  const [forecast, setForecast] = useState(null);
  const [loadingForecast, setLoadingForecast] = useState(true);
  const [forecastError, setForecastError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadMonitoring() {
      setLoadingMonitoring(true);
      setMonitoringError('');

      try {
        const response = await api.get('/pattern-monitoring/');
        if (!isMounted) return;
        setMonitoring(response.data);
      } catch (error) {
        if (!isMounted) return;
        console.error('Failed to load pattern monitoring:', error);
        setMonitoringError('Failed to load AI-based pattern monitoring.');
      } finally {
        if (isMounted) {
          setLoadingMonitoring(false);
        }
      }
    }

    async function loadForecast() {
      setLoadingForecast(true);
      setForecastError('');

      try {
        const response = await api.get('/predictive-analytics/');
        if (!isMounted) return;
        setForecast(response.data);
      } catch (error) {
        if (!isMounted) return;
        console.error('Failed to load predictive analytics:', error);
        setForecastError('Failed to load predictive analytics.');
      } finally {
        if (isMounted) {
          setLoadingForecast(false);
        }
      }
    }

    loadMonitoring();
    loadForecast();

    return () => {
      isMounted = false;
    };
  }, []);

  const watchlist = useMemo(() => monitoring?.summary?.top_watchlist || [], [monitoring]);
  const cdcReports = useMemo(() => monitoring?.cdc_reports || [], [monitoring]);
  const systemPatterns = useMemo(() => monitoring?.system_patterns || [], [monitoring]);
  const summary = monitoring?.summary || {};

  const forecastSummary = forecast?.summary || {};
  const forecastAssumptions = forecast?.assumptions || {};
  const forecastSeries = forecast?.chart_series || {};
  const topRisks = forecast?.top_risks || [];
  const allForecasts = forecast?.cdc_forecasts || [];
  const featuredForecast = topRisks[0] || allForecasts[0] || null;

  return (
    <div className="space-y-6">
      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Analytics</p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">Advanced Analytics, Predictive Insights, and Pattern Monitoring</h1>
        <p className="mt-3 text-slate-600">
          Explore performance analysis, forecast future service pressure, and monitor warning signals for early intervention and better CSWDO decision-making.
        </p>

        <div className="mt-6 rounded-[24px] border border-indigo-100 bg-[linear-gradient(135deg,_#eef2ff,_#f8fafc)] p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-700">Important Comparison</p>
              <h2 className="mt-2 text-xl font-bold text-slate-900">National-to-Barangay Benchmark</h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                Review how each barangay performs against national standards for enrollment utilization, reporting, and facility compliance.
              </p>
            </div>
            <Link
              to="/admin/national-benchmark"
              className="inline-flex items-center justify-center rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Open Benchmark Page
            </Link>
          </div>
        </div>
      </section>

      <section className="rounded-[26px] border border-sky-100 bg-[linear-gradient(135deg,_#f8fdff_0%,_#eef7ff_48%,_#f8fafc_100%)] p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-sky-700">AI-Based Pattern Monitoring</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">Early warning signals for enrollment, reports, and performance</h2>
          </div>
          <div className="rounded-full bg-sky-100 px-4 py-2 text-sm font-semibold text-sky-800">
            Rule-based AI monitoring
          </div>
        </div>

        {monitoringError ? (
          <div className="mt-6 rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-700">
            {monitoringError}
          </div>
        ) : null}

        {loadingMonitoring ? (
          <div className="mt-6 rounded-[20px] border border-slate-200 bg-white px-4 py-6 text-sm text-slate-500">
            Loading pattern monitoring results...
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 md:grid-cols-5">
              <div className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">CDC Analyzed</p>
                <p className="mt-3 text-3xl font-bold text-slate-900">{summary.total_cdcs_analyzed || 0}</p>
              </div>
              <div className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Total Alerts</p>
                <p className="mt-3 text-3xl font-bold text-slate-900">{summary.total_alerts || 0}</p>
              </div>
              <div className="rounded-[22px] border border-rose-200 bg-rose-50 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">High Severity</p>
                <p className="mt-3 text-3xl font-bold text-rose-800">{summary.high_severity_alerts || 0}</p>
              </div>
              <div className="rounded-[22px] border border-amber-200 bg-amber-50 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">Medium Severity</p>
                <p className="mt-3 text-3xl font-bold text-amber-800">{summary.medium_severity_alerts || 0}</p>
              </div>
              <div className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Low Severity</p>
                <p className="mt-3 text-3xl font-bold text-slate-900">{summary.low_severity_alerts || 0}</p>
              </div>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <section className="rounded-[24px] border border-white/80 bg-white/95 p-5 shadow-sm">
                <h3 className="text-2xl font-semibold text-slate-900">Priority Watchlist</h3>
                <p className="mt-2 text-sm text-slate-500">Centers flagged by the system because of unusual or concerning patterns.</p>
                <div className="mt-5 space-y-3">
                  {watchlist.length > 0 ? (
                    watchlist.map((alert, index) => (
                      <div key={`${alert.cdc_id}-${alert.type}-${index}`} className={`rounded-[18px] border p-4 ${severityClasses[alert.severity] || severityClasses.low}`}>
                        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                          <div>
                            <p className="text-sm font-semibold uppercase tracking-[0.18em]">{alert.severity} severity</p>
                            <h4 className="mt-1 text-lg font-bold">{alert.cdc_name}</h4>
                            <p className="text-sm opacity-80">{alert.barangay}</p>
                          </div>
                          <div className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold uppercase">
                            {alert.type.replaceAll('_', ' ')}
                          </div>
                        </div>
                        <p className="mt-3 text-sm">{alert.message}</p>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500">
                      No major patterns were flagged in the current dataset.
                    </p>
                  )}
                </div>
              </section>

              <section className="rounded-[24px] border border-white/80 bg-white/95 p-5 shadow-sm">
                <h3 className="text-2xl font-semibold text-slate-900">System Pattern Summary</h3>
                <p className="mt-2 text-sm text-slate-500">Most common patterns seen across CDCs in the current monitoring run.</p>
                <div className="mt-5 space-y-3">
                  {systemPatterns.length > 0 ? (
                    systemPatterns.map((pattern) => (
                      <div key={pattern.type} className="rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-4">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <p className="text-base font-semibold text-slate-900">{pattern.label}</p>
                            <p className="mt-1 text-sm text-slate-500">{pattern.type.replaceAll('_', ' ')}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-bold text-sky-700">{pattern.affected_cdcs}</p>
                            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">affected CDCs</p>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500">
                      No system-wide patterns were found.
                    </p>
                  )}
                </div>
              </section>
            </div>

            <section className="mt-6 rounded-[24px] border border-white/80 bg-white/95 p-5 shadow-sm">
              <h3 className="text-2xl font-semibold text-slate-900">CDC Pattern Details</h3>
              <p className="mt-2 text-sm text-slate-500">Detailed monitoring output for each center, including alerts and current performance standing.</p>
              <div className="mt-5 overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-100 text-left text-slate-600">
                    <tr>
                      <th className="rounded-l-2xl px-4 py-3 font-semibold">CDC</th>
                      <th className="px-4 py-3 font-semibold">Barangay</th>
                      <th className="px-4 py-3 font-semibold">Enrollment</th>
                      <th className="px-4 py-3 font-semibold">Overall Score</th>
                      <th className="px-4 py-3 font-semibold">Alerts</th>
                      <th className="rounded-r-2xl px-4 py-3 font-semibold">Main Concern</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cdcReports.map((item) => (
                      <tr key={item.cdc_id} className="border-b border-slate-100 last:border-b-0">
                        <td className="px-4 py-3 font-semibold text-slate-800">{item.cdc_name}</td>
                        <td className="px-4 py-3 text-slate-600">{item.barangay}</td>
                        <td className="px-4 py-3">{item.current_enrollment} / {item.max_capacity}</td>
                        <td className="px-4 py-3">{item.current_overall_score}</td>
                        <td className="px-4 py-3">{item.alerts.length}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {item.alerts[0]?.message || 'No active pattern alert'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </section>

      <section className="rounded-[26px] border border-white/80 bg-white/90 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <h2 className="mb-2 text-2xl font-semibold text-[#0f4b94]">Current Capacity and Performance Analysis</h2>
        <p className="mb-4 text-sm text-slate-500">Compare current results and trends across daycare centers.</p>
        <Charts />
      </section>

      <BenchmarkComparison />

      <section className="rounded-[26px] border-2 border-sky-100 bg-gradient-to-r from-sky-50 to-indigo-50 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-sky-700">Predictive Analytics</p>
            <h2 className="text-3xl font-bold text-slate-900">Forecast future capacity pressure and service demand</h2>
            <p className="mt-2 max-w-3xl text-slate-600">
              Forecasts combine current enrollment, historical report signals, barangay child-service gaps, and SNP recommendations to estimate where pressure will build next.
            </p>
          </div>
          <div className="rounded-full bg-gradient-to-r from-sky-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white">
            Data-driven forecasting engine
          </div>
        </div>

        {forecastError ? (
          <div className="mt-6 rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-700">
            {forecastError}
          </div>
        ) : null}

        {loadingForecast ? (
          <div className="mt-6 rounded-[20px] border border-slate-200 bg-white px-4 py-6 text-sm text-slate-500">
            Loading predictive analytics...
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 md:grid-cols-5">
              <div className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">CDC Forecasted</p>
                <p className="mt-3 text-3xl font-bold text-slate-900">{forecastSummary.total_cdcs_forecasted || 0}</p>
              </div>
              <div className="rounded-[22px] border border-rose-200 bg-rose-50 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">High Risk CDCs</p>
                <p className="mt-3 text-3xl font-bold text-rose-800">{forecastSummary.high_risk_cdcs || 0}</p>
              </div>
              <div className="rounded-[22px] border border-amber-200 bg-amber-50 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">Medium Risk CDCs</p>
                <p className="mt-3 text-3xl font-bold text-amber-800">{forecastSummary.medium_risk_cdcs || 0}</p>
              </div>
              <div className="rounded-[22px] border border-sky-200 bg-sky-50 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">Average Growth</p>
                <p className="mt-3 text-3xl font-bold text-sky-800">{forecastSummary.average_projected_growth_rate || 0}%</p>
              </div>
              <div className="rounded-[22px] border border-indigo-200 bg-indigo-50 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-700">Projected Capacity Gap</p>
                <p className="mt-3 text-3xl font-bold text-indigo-800">{forecastSummary.projected_capacity_gap_total || 0}</p>
              </div>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-lg bg-white p-4 shadow-md">
                <h3 className="mb-2 text-xl font-semibold text-green-600">Projected Enrollment</h3>
                <p className="mb-4 text-sm text-slate-600">Expected system-wide enrollment trend over the forecast horizon.</p>
                <PredictionChart
                  labels={forecastSeries.labels}
                  values={forecastSeries.enrollment}
                  label="Projected Enrollment"
                  colors={{ border: 'rgb(34, 197, 94)', fill: 'rgba(34, 197, 94, 0.12)' }}
                />
                <div className="mt-4 text-center">
                  <span className="text-2xl font-bold text-green-600">
                    {forecastSeries.enrollment?.length ? forecastSeries.enrollment[forecastSeries.enrollment.length - 1] : 0}
                  </span>
                  <p className="text-xs text-slate-500">Projected children by final forecast year</p>
                </div>
              </div>

              <div className="rounded-lg bg-white p-4 shadow-md">
                <h3 className="mb-2 text-xl font-semibold text-red-600">Capacity Gap Forecast</h3>
                <p className="mb-4 text-sm text-slate-600">How far projected demand may exceed current session-adjusted capacity.</p>
                <PredictionChart
                  labels={forecastSeries.labels}
                  values={forecastSeries.capacity_gap}
                  label="Capacity Gap"
                  colors={{ border: 'rgb(239, 68, 68)', fill: 'rgba(239, 68, 68, 0.12)' }}
                />
                <div className="mt-4 text-center">
                  <span className="text-2xl font-bold text-red-600">
                    {forecastSeries.capacity_gap?.length ? forecastSeries.capacity_gap[forecastSeries.capacity_gap.length - 1] : 0}
                  </span>
                  <p className="text-xs text-slate-500">Projected slot shortage by final forecast year</p>
                </div>
              </div>

              <div className="rounded-lg bg-white p-4 shadow-md">
                <h3 className="mb-2 text-xl font-semibold text-orange-600">Forecast SNP Demand</h3>
                <p className="mb-4 text-sm text-slate-600">Projected additional child demand likely to flow into SNP or related intervention programs.</p>
                <PredictionChart
                  labels={forecastSeries.labels}
                  values={forecastSeries.snp_demand}
                  label="SNP Demand"
                  colors={{ border: 'rgb(249, 115, 22)', fill: 'rgba(249, 115, 22, 0.12)' }}
                />
                <div className="mt-4 text-center">
                  <span className="text-2xl font-bold text-orange-600">
                    {forecastSeries.snp_demand?.length ? forecastSeries.snp_demand[forecastSeries.snp_demand.length - 1] : 0}
                  </span>
                  <p className="text-xs text-slate-500">Projected intervention demand by final forecast year</p>
                </div>
              </div>

              <div className="rounded-lg bg-white p-4 shadow-md">
                <h3 className="mb-2 text-xl font-semibold text-blue-600">Expansion Budget Signal</h3>
                <p className="mb-4 text-sm text-slate-600">Estimated budget signal tied to future capacity gaps and expansion need.</p>
                <PredictionChart
                  labels={forecastSeries.labels}
                  values={forecastSeries.budget_needs}
                  label="Budget Need"
                  colors={{ border: 'rgb(59, 130, 246)', fill: 'rgba(59, 130, 246, 0.12)' }}
                  valueSuffix=" PHP"
                />
                <div className="mt-4 text-center">
                  <span className="text-xl font-bold text-blue-600">
                    {forecastSeries.budget_needs?.length
                      ? currencyFormatter.format(forecastSeries.budget_needs[forecastSeries.budget_needs.length - 1])
                      : currencyFormatter.format(0)}
                  </span>
                  <p className="text-xs text-slate-500">Indicative additional budget by final forecast year</p>
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
              <section className="rounded-[24px] border border-white/80 bg-white/95 p-5 shadow-sm">
                <h3 className="text-2xl font-semibold text-slate-900">Forecast Assumptions</h3>
                <p className="mt-2 text-sm text-slate-500">
                  This panel explains what the predictive model is using and how much confidence to place in the result.
                </p>

                <div className="mt-5 rounded-[20px] border border-sky-100 bg-sky-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">Model</p>
                  <p className="mt-2 text-lg font-bold text-slate-900">{forecastAssumptions.model_name || 'Forecast model unavailable'}</p>
                  <p className="mt-2 text-sm text-slate-600">
                    Horizon: {forecastAssumptions.forecast_horizon_years || 0} years
                  </p>
                </div>

                <div className="mt-4 space-y-3">
                  {(forecastAssumptions.drivers || []).map((driver) => (
                    <div key={driver.name} className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold text-slate-900">{driver.name}</p>
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                          {driver.weight}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{driver.description}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-[20px] border border-amber-100 bg-amber-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Confidence Method</p>
                  <p className="mt-2 text-sm text-slate-700">{forecastAssumptions.confidence_method?.description}</p>
                  <ul className="mt-3 space-y-1 text-sm text-slate-600">
                    <li>- {forecastAssumptions.confidence_method?.history_points_rule}</li>
                    <li>- {forecastAssumptions.confidence_method?.gap_analysis_bonus}</li>
                    <li>- Score range: {forecastAssumptions.confidence_method?.score_range}</li>
                  </ul>
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <div className="rounded-[18px] border border-slate-200 bg-white p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Average History Points</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      {forecastAssumptions.data_inputs?.average_history_points_per_cdc || 0}
                    </p>
                  </div>
                  <div className="rounded-[18px] border border-slate-200 bg-white p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Active Data Inputs</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                      {forecastAssumptions.data_inputs?.uses_report_history ? <span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-800">Report history</span> : null}
                      {forecastAssumptions.data_inputs?.uses_gap_analysis ? <span className="rounded-full bg-sky-100 px-2 py-1 text-sky-800">Gap analysis</span> : null}
                      {forecastAssumptions.data_inputs?.uses_snp_recommendations ? <span className="rounded-full bg-violet-100 px-2 py-1 text-violet-800">SNP recommendations</span> : null}
                    </div>
                  </div>
                </div>

                {featuredForecast ? (
                  <div className="mt-5 rounded-[20px] border border-indigo-100 bg-indigo-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">Example CDC Breakdown</p>
                    <h4 className="mt-2 text-lg font-bold text-slate-900">{featuredForecast.cdc_name}</h4>
                    <p className="text-sm text-slate-600">{featuredForecast.barangay}</p>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <div className="rounded-[16px] bg-white p-3">
                        <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Historical trend input</p>
                        <p className="mt-1 text-xl font-bold text-slate-900">
                          {featuredForecast.assumption_breakdown?.historical_growth_percent || 0}%
                        </p>
                      </div>
                      <div className="rounded-[16px] bg-white p-3">
                        <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Demand pressure input</p>
                        <p className="mt-1 text-xl font-bold text-slate-900">
                          {featuredForecast.assumption_breakdown?.demand_pressure_percent || 0}%
                        </p>
                      </div>
                      <div className="rounded-[16px] bg-white p-3">
                        <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Utilization pressure</p>
                        <p className="mt-1 text-xl font-bold text-slate-900">
                          {featuredForecast.assumption_breakdown?.utilization_pressure_percent || 0}%
                        </p>
                      </div>
                      <div className="rounded-[16px] bg-white p-3">
                        <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Stability adjustment</p>
                        <p className="mt-1 text-xl font-bold text-slate-900">
                          {featuredForecast.assumption_breakdown?.stability_adjustment_percent || 0}%
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 text-sm text-slate-600">
                      Final projected growth for this CDC: <span className="font-semibold text-slate-900">{featuredForecast.projected_growth_rate}%</span>
                    </p>
                  </div>
                ) : null}

                <div className="mt-5 rounded-[20px] border border-rose-100 bg-rose-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-700">Limitations</p>
                  <ul className="mt-3 space-y-1 text-sm text-slate-600">
                    {(forecastAssumptions.limitations || []).map((item) => (
                      <li key={item}>- {item}</li>
                    ))}
                  </ul>
                </div>
              </section>

              <section className="rounded-[24px] border border-white/80 bg-white/95 p-5 shadow-sm">
                <h3 className="text-2xl font-semibold text-slate-900">Highest Risk Forecasts</h3>
                <p className="mt-2 text-sm text-slate-500">Centers most likely to need capacity action based on growth, gaps, and demand drivers.</p>
                <div className="mt-5 space-y-3">
                  {topRisks.length > 0 ? (
                    topRisks.map((item) => (
                      <div key={item.cdc_id} className={`rounded-[18px] border p-4 ${riskClasses[item.risk_level] || riskClasses.low}`}>
                        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                          <div>
                            <p className="text-sm font-semibold uppercase tracking-[0.18em]">{item.risk_level} risk</p>
                            <h4 className="mt-1 text-lg font-bold">{item.cdc_name}</h4>
                            <p className="text-sm opacity-80">{item.barangay}</p>
                          </div>
                          <div className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold uppercase">
                            Risk score {item.risk_score}
                          </div>
                        </div>
                        <div className="mt-3 grid gap-2 md:grid-cols-3">
                          <div className="rounded-2xl bg-white/70 px-3 py-2">
                            <p className="text-xs uppercase tracking-[0.16em]">Growth</p>
                            <p className="mt-1 text-lg font-bold">{item.projected_growth_rate}%</p>
                          </div>
                          <div className="rounded-2xl bg-white/70 px-3 py-2">
                            <p className="text-xs uppercase tracking-[0.16em]">Final Enrollment</p>
                            <p className="mt-1 text-lg font-bold">{item.projected_enrollment_final_year}</p>
                          </div>
                          <div className="rounded-2xl bg-white/70 px-3 py-2">
                            <p className="text-xs uppercase tracking-[0.16em]">Capacity Gap</p>
                            <p className="mt-1 text-lg font-bold">{item.projected_capacity_gap}</p>
                          </div>
                        </div>
                        <ul className="mt-3 space-y-1 text-sm">
                          {item.drivers.map((driver, index) => (
                            <li key={`${item.cdc_id}-driver-${index}`}>- {driver}</li>
                          ))}
                        </ul>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500">
                      No forecast risks were generated from the current dataset.
                    </p>
                  )}
                </div>
              </section>

              <section className="rounded-[24px] border border-white/80 bg-white/95 p-5 shadow-sm">
                <h3 className="text-2xl font-semibold text-slate-900">Forecast Detail Table</h3>
                <p className="mt-2 text-sm text-slate-500">Use this to compare forecast confidence, time to capacity pressure, and barangay need signals.</p>
                <div className="mt-5 overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-100 text-left text-slate-600">
                      <tr>
                        <th className="rounded-l-2xl px-4 py-3 font-semibold">CDC</th>
                        <th className="px-4 py-3 font-semibold">Current Utilization</th>
                        <th className="px-4 py-3 font-semibold">Growth Rate</th>
                        <th className="px-4 py-3 font-semibold">Years to Breach</th>
                        <th className="px-4 py-3 font-semibold">Need Gap 2-4</th>
                        <th className="px-4 py-3 font-semibold">Confidence</th>
                        <th className="rounded-r-2xl px-4 py-3 font-semibold">Risk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allForecasts.map((item) => (
                        <tr key={item.cdc_id} className="border-b border-slate-100 last:border-b-0">
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            <div>{item.cdc_name}</div>
                            <div className="text-xs font-normal text-slate-500">{item.barangay}</div>
                          </td>
                          <td className="px-4 py-3">{item.current_utilization}%</td>
                          <td className="px-4 py-3">{item.projected_growth_rate}%</td>
                          <td className="px-4 py-3">{item.years_until_capacity_breach ?? 'No breach in horizon'}</td>
                          <td className="px-4 py-3">{item.barangay_need.public_cdc_gap_2_4}</td>
                          <td className="px-4 py-3">{item.confidence_score}%</td>
                          <td className="px-4 py-3">
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${riskClasses[item.risk_level] || riskClasses.low}`}>
                              {item.risk_level}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default AnalyticsPage;
