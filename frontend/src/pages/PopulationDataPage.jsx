import React, { useEffect, useMemo, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  Legend,
  LinearScale,
  Title,
  Tooltip,
} from 'chart.js';
import api from '../api';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Title, Tooltip, Legend);

const formatNumber = (value) => Number(value || 0).toLocaleString();
const formatPercent = (value) => `${Number(value || 0).toFixed(2)}%`;
const formatCurrency = (value) => `PHP ${Number(value || 0).toLocaleString()}`;

const ageLabels = {
  infants_0_1: 'Infants 0-1',
  toddlers_2_3: 'Toddlers 2-3',
  preschool_4_5: 'Preschool 4-5',
  early_school_6_9: 'Early School 6-9',
  pre_teen_10_12: 'Pre-Teen 10-12',
  adolescents_13_17: 'Adolescents 13-17',
  young_adults_18_24: 'Young Adults 18-24',
  adults_25_59: 'Adults 25-59',
  seniors_60_plus: 'Seniors 60+',
};

function StatCard({ label, value, tone = 'blue', hint }) {
  const tones = {
    blue: 'border-blue-200 bg-blue-50 text-blue-700',
    green: 'border-green-200 bg-green-50 text-green-700',
    amber: 'border-amber-200 bg-amber-50 text-amber-700',
    rose: 'border-rose-200 bg-rose-50 text-rose-700',
  };

  return (
    <div className={`rounded-[24px] border p-5 shadow-sm ${tones[tone]}`}>
      <p className="text-sm font-semibold uppercase tracking-[0.18em]">{label}</p>
      <p className="mt-3 text-3xl font-bold">{value}</p>
      {hint && <p className="mt-2 text-sm text-slate-600">{hint}</p>}
    </div>
  );
}

function PopulationDataPage() {
  const [receivedData, setReceivedData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [barangaySearch, setBarangaySearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  useEffect(() => {
    fetchPopulationData();
  }, []);

  const fetchPopulationData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/population-data/');
      const cswdoData = (response.data || []).filter(
        (item) => item.status === 'sent_to_cswdo' || item.status === 'received_by_cswdo'
      );
      setReceivedData(cswdoData);
      setError('');
    } catch (err) {
      console.error('Failed to fetch population data:', err);
      setError('Failed to load population data.');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkReceived = async (dataId) => {
    try {
      await api.post(`/population-data/${dataId}/mark_received_by_cswdo/`);
      await fetchPopulationData();
    } catch (err) {
      console.error('Failed to mark as received:', err);
      alert('Failed to mark data as received.');
    }
  };

  const handleDownload = (data) => {
    if (!data?.data_file) {
      alert('No uploaded file is available for download.');
      return;
    }
    window.open(data.data_file, '_blank', 'noopener,noreferrer');
  };

  const processedData = useMemo(
    () => receivedData.filter((item) => item.status === 'received_by_cswdo'),
    [receivedData]
  );
  const pendingData = useMemo(
    () => receivedData.filter((item) => item.status === 'sent_to_cswdo'),
    [receivedData]
  );

  const totals = useMemo(() => {
    return processedData.reduce(
      (acc, item) => {
        acc.population += item.total_population || 0;
        acc.records += item.total_records || 0;
        acc.sources += item.data_sources || 0;
        return acc;
      },
      { population: 0, records: 0, sources: 0 }
    );
  }, [processedData]);

  const analysis = selectedAnalysis?.analysis_results || {};
  const executiveSummary = analysis.executive_summary || {};
  const barangayBreakdown = analysis.geographic_analysis?.barangay_breakdown || selectedAnalysis?.barangay_breakdown || {};
  const barangayRows = Object.entries(barangayBreakdown);
  const ageDistribution = analysis.age_distribution || selectedAnalysis?.age_distribution || {};
  const ageRows = Object.entries(ageDistribution);
  const interventions = analysis.risk_assessment?.intervention_priorities || [];
  const policyRecommendations = analysis.policy_recommendations || {};
  const budget = analysis.resource_allocation?.budget_allocation || {};
  const staffing = analysis.resource_allocation?.staffing_requirements || {};
  const filteredBarangayRows = useMemo(() => {
    return barangayRows.filter(([barangay, data]) => {
      const matchesSearch = barangay.toLowerCase().includes(barangaySearch.trim().toLowerCase());
      const matchesPriority = priorityFilter === 'all' || (data.planning_priority || 'standard') === priorityFilter;
      return matchesSearch && matchesPriority;
    });
  }, [barangayRows, barangaySearch, priorityFilter]);
  const topBarangays = filteredBarangayRows.slice(0, 8);
  const topChildrenBarangays = filteredBarangayRows.slice(0, 5);
  const highestUnderFiveBarangays = [...filteredBarangayRows]
    .sort((a, b) => (b[1].under_five_total || 0) - (a[1].under_five_total || 0))
    .slice(0, 5);
  const highestVulnerabilityBarangays = [...filteredBarangayRows]
    .sort(
      (a, b) =>
        ((b[1].low_income_families || 0) + (b[1].persons_with_disability || 0) + (b[1].single_parent_households || 0)) -
        ((a[1].low_income_families || 0) + (a[1].persons_with_disability || 0) + (a[1].single_parent_households || 0))
    )
    .slice(0, 5);

  const barangayChildrenChartData = useMemo(() => ({
    labels: topBarangays.map(([barangay]) => barangay),
    datasets: [
      {
        label: 'Children 0-17',
        data: topBarangays.map(([, data]) => data.children_total || 0),
        backgroundColor: '#0284c7',
        borderRadius: 12,
      },
      {
        label: 'Under 5',
        data: topBarangays.map(([, data]) => data.under_five_total || 0),
        backgroundColor: '#f59e0b',
        borderRadius: 12,
      },
    ],
  }), [topBarangays]);

  const ageChartData = useMemo(() => ({
    labels: ageRows.map(([key]) => ageLabels[key] || key),
    datasets: [
      {
        data: ageRows.map(([, data]) => data.count || 0),
        backgroundColor: ['#0f766e', '#0284c7', '#7c3aed', '#f59e0b', '#ef4444', '#14b8a6', '#2563eb', '#64748b', '#a855f7'],
        borderColor: '#ffffff',
        borderWidth: 2,
      },
    ],
  }), [ageRows]);

  const barChartOptions = useMemo(() => ({
    responsive: true,
    plugins: {
      legend: { position: 'top' },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { precision: 0 },
      },
    },
  }), []);

  const doughnutOptions = useMemo(() => ({
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 12, padding: 14 },
      },
    },
  }), []);

  const handleExportBarangayCsv = () => {
    if (!filteredBarangayRows.length) {
      alert('No barangay summary is available for export.');
      return;
    }

    const headers = [
      'Barangay',
      'Total Population',
      'Children 0-17',
      'Under 5',
      'School Age 6-12',
      'Adolescents 13-17',
      'Persons With Disability',
      'Single Parent Households',
      'Low Income Families',
      'Planning Priority',
    ];

    const lines = filteredBarangayRows.map(([barangay, data]) => [
      barangay,
      data.count || 0,
      data.children_total || 0,
      data.under_five_total || 0,
      data.school_age_total || 0,
      data.adolescent_total || 0,
      data.persons_with_disability || 0,
      data.single_parent_households || 0,
      data.low_income_families || 0,
      data.planning_priority || 'standard',
    ]);

    const csv = [headers, ...lines]
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeTitle = (selectedAnalysis?.title || 'population-summary').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    link.href = url;
    link.download = `${safeTitle}-barangay-summary.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrintSummary = () => {
    if (!selectedAnalysis) {
      return;
    }

    const printWindow = window.open('', '_blank', 'width=1100,height=850');
    if (!printWindow) {
      alert('Please allow pop-ups to print the planning summary.');
      return;
    }

    const summaryRows = filteredBarangayRows
      .map(
        ([barangay, data]) => `
          <tr>
            <td>${barangay}</td>
            <td>${formatNumber(data.count)}</td>
            <td>${formatNumber(data.children_total)}</td>
            <td>${formatNumber(data.under_five_total)}</td>
            <td>${formatNumber(data.school_age_total)}</td>
            <td>${formatNumber(data.adolescent_total)}</td>
            <td>${data.planning_priority || 'standard'}</td>
          </tr>
        `
      )
      .join('');

    const highlights = (analysis.planning_highlights || []).map((item) => `<li>${item}</li>`).join('');
    const topBarangayLabel = executiveSummary.highest_child_population_barangay?.barangay || 'N/A';
    const topBarangayCount = executiveSummary.highest_child_population_barangay?.children_total || 0;

    printWindow.document.write(`
      <html>
        <head>
          <title>${selectedAnalysis.title} - CSWDO Planning Summary</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 32px; color: #0f172a; }
            h1, h2, h3 { margin-bottom: 8px; }
            .meta, .cards { margin-bottom: 24px; }
            .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
            .card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px; background: #f8fafc; }
            table { width: 100%; border-collapse: collapse; margin-top: 14px; }
            th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
            th { background: #e2e8f0; }
            ul { margin-top: 8px; }
          </style>
        </head>
        <body>
          <h1>CSWDO Barangay Population Planning Summary</h1>
          <div class="meta">
            <p><strong>Submission:</strong> ${selectedAnalysis.title}</p>
            <p><strong>Prepared from analytics dashboard:</strong> ${new Date().toLocaleDateString()}</p>
          </div>
          <div class="cards">
            <div class="card"><strong>Total Population</strong><br />${formatNumber(executiveSummary.total_population || selectedAnalysis.total_population)}</div>
            <div class="card"><strong>Children 0-17</strong><br />${formatNumber(executiveSummary.child_population)}</div>
            <div class="card"><strong>Under Five</strong><br />${formatNumber(executiveSummary.under_five_population)}</div>
            <div class="card"><strong>Top Child Concentration</strong><br />${topBarangayLabel} (${formatNumber(topBarangayCount)})</div>
          </div>
          <h2>Planning Highlights</h2>
          <ul>${highlights}</ul>
          <h2>Barangay Summary Table</h2>
          <table>
            <thead>
              <tr>
                <th>Barangay</th>
                <th>Total Population</th>
                <th>Children</th>
                <th>Under 5</th>
                <th>School Age</th>
                <th>Adolescents</th>
                <th>Priority</th>
              </tr>
            </thead>
            <tbody>${summaryRows}</tbody>
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[30px] border border-sky-100 bg-[radial-gradient(circle_at_top_left,_rgba(14,116,144,0.18),_transparent_38%),linear-gradient(135deg,_#f8fdff_0%,_#eef7ff_45%,_#f8fafc_100%)] p-7 shadow-[0_28px_80px_-42px_rgba(15,23,42,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-sky-700">CSWDO Population Intelligence</p>
        <h1 className="mt-3 max-w-4xl text-3xl font-bold text-slate-900">Barangay population analytics for planning, targeting, and real program decisions</h1>
        <p className="mt-3 max-w-3xl text-slate-600">
          Review population files from City Planning, confirm receipt, and use barangay-level summaries to identify where children, under-five clients,
          adolescents, and vulnerable households are concentrated.
        </p>
      </section>

      {loading && (
        <div className="rounded-[24px] border border-slate-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-sky-600" />
          <p className="text-slate-600">Loading population analytics data...</p>
        </div>
      )}

      {error && (
        <div className="rounded-[24px] border border-rose-200 bg-rose-50 p-6 text-rose-700 shadow-sm">
          <p className="text-lg font-semibold">Population data could not be loaded</p>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard label="Processed Files" value={formatNumber(processedData.length)} tone="green" hint="Already received and analyzed by CSWDO" />
            <StatCard label="Pending Files" value={formatNumber(pendingData.length)} tone="amber" hint="Waiting for CSWDO confirmation" />
            <StatCard label="Total Population" value={formatNumber(totals.population)} tone="blue" hint="Combined population from processed submissions" />
            <StatCard label="Total Records" value={formatNumber(totals.records)} tone="rose" hint="Rows successfully analyzed from uploaded datasets" />
          </div>

          {pendingData.length > 0 && (
            <section className="rounded-[28px] border border-amber-100 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Pending population files</h2>
                  <p className="text-sm text-slate-600">These submissions were forwarded by City Planning and still need CSWDO confirmation.</p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {pendingData.map((data) => (
                  <div key={data.id} className="rounded-[22px] border border-amber-200 bg-amber-50/70 p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">{data.title}</h3>
                        <p className="mt-1 text-sm text-slate-600">
                          Submitted by {data.submitted_by_name || 'Unknown'} on {new Date(data.submitted_on).toLocaleDateString()}.
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                          Records: {formatNumber(data.total_records)} | Description: {data.description || 'No additional notes'}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => handleDownload(data)}
                          className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                        >
                          Download file
                        </button>
                        <button
                          onClick={() => handleMarkReceived(data.id)}
                          className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                        >
                          Mark received and analyze
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Processed population submissions</h2>
                <p className="text-sm text-slate-600">Open a submission to review barangay-level child counts, vulnerabilities, and suggested planning priorities.</p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {processedData.map((data) => (
                <div key={data.id} className="rounded-[22px] border border-slate-200 bg-slate-50/60 p-5">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{data.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">
                        Total population: {formatNumber(data.total_population)} | Records analyzed: {formatNumber(data.total_records)} | Barangay sources:{' '}
                        {formatNumber(data.data_sources)}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        Received by CSWDO: {data.received_by_cswdo_on ? new Date(data.received_by_cswdo_on).toLocaleDateString() : 'Pending'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => handleDownload(data)}
                        className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                      >
                        Download file
                      </button>
                      <button
                        onClick={() => setSelectedAnalysis(data)}
                        className="rounded-full bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800"
                      >
                        View analytics
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {processedData.length === 0 && (
                <div className="rounded-[22px] border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <p className="text-lg font-semibold text-slate-700">No processed population data yet</p>
                  <p className="mt-2 text-sm text-slate-500">Once CSWDO marks a forwarded file as received, barangay analytics will appear here.</p>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {selectedAnalysis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[94vh] w-full max-w-7xl overflow-y-auto rounded-[30px] bg-white shadow-2xl">
            <div className="border-b border-slate-200 bg-[linear-gradient(135deg,_#eff6ff_0%,_#ffffff_58%,_#f8fafc_100%)] p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.22em] text-sky-700">Population Analytics Dashboard</p>
                  <h2 className="mt-2 text-3xl font-bold text-slate-900">{selectedAnalysis.title}</h2>
                  <p className="mt-2 max-w-3xl text-sm text-slate-600">
                    A planning-oriented summary of the uploaded population data for CSWDO program targeting, barangay prioritization, and resource allocation.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={handleExportBarangayCsv}
                    className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Export CSV
                  </button>
                  <button
                    onClick={handlePrintSummary}
                    className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    Print summary
                  </button>
                  <button
                    onClick={() => setSelectedAnalysis(null)}
                    className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Close dashboard
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-8 p-6">
              {analysis.error && (
                <div className="rounded-[22px] border border-amber-200 bg-amber-50 p-5 text-amber-800">
                  <p className="font-semibold">Analytics note</p>
                  <p className="mt-1 text-sm">{analysis.error}</p>
                </div>
              )}

              <section className="grid gap-4 md:grid-cols-4">
                <StatCard label="Total Population" value={formatNumber(executiveSummary.total_population || selectedAnalysis.total_population)} tone="blue" />
                <StatCard label="Children 0-17" value={formatNumber(executiveSummary.child_population)} tone="green" hint={formatPercent(executiveSummary.child_population_percentage)} />
                <StatCard label="Under Five" value={formatNumber(executiveSummary.under_five_population)} tone="amber" />
                <StatCard
                  label="Data Quality"
                  value={formatPercent(analysis.data_quality_score)}
                  tone="rose"
                  hint={`Dependency ratio: ${formatPercent(analysis.dependency_ratio)}`}
                />
              </section>

              {(analysis.planning_highlights || []).length > 0 && (
                <section className="rounded-[26px] border border-sky-100 bg-sky-50/70 p-6">
                  <h3 className="text-xl font-bold text-slate-900">Planning highlights</h3>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {analysis.planning_highlights.map((item, index) => (
                      <div key={index} className="rounded-[18px] border border-sky-100 bg-white p-4 text-sm text-slate-700 shadow-sm">
                        {item}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="grid gap-6 xl:grid-cols-2">
                <div className="rounded-[26px] border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-slate-900">Children by barangay</h3>
                    <span className="text-sm text-slate-500">Top {topBarangays.length} barangays</span>
                  </div>
                  <div className="mt-5 h-[320px]">
                    {topBarangays.length > 0 ? (
                      <Bar data={barangayChildrenChartData} options={barChartOptions} />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-500">No barangay chart data available.</div>
                    )}
                  </div>
                </div>

                <div className="rounded-[26px] border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-slate-900">Population age profile</h3>
                    <span className="text-sm text-slate-500">Submission distribution</span>
                  </div>
                  <div className="mt-5 h-[320px]">
                    {ageRows.length > 0 ? (
                      <Doughnut data={ageChartData} options={doughnutOptions} />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-500">No age distribution data available.</div>
                    )}
                  </div>
                </div>
              </section>

              <section className="rounded-[26px] border border-slate-200 bg-white p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Barangay review controls</h3>
                    <p className="mt-1 text-sm text-slate-600">Filter the summary to focus on the barangays that need attention right now.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Search Barangay</span>
                      <input
                        type="text"
                        value={barangaySearch}
                        onChange={(event) => setBarangaySearch(event.target.value)}
                        placeholder="Type barangay name"
                        className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Priority Filter</span>
                      <select
                        value={priorityFilter}
                        onChange={(event) => setPriorityFilter(event.target.value)}
                        className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      >
                        <option value="all">All priorities</option>
                        <option value="high">High priority</option>
                        <option value="medium">Medium priority</option>
                        <option value="standard">Standard priority</option>
                      </select>
                    </label>
                  </div>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <StatCard label="Visible Barangays" value={formatNumber(filteredBarangayRows.length)} tone="blue" hint="Barangays currently shown in the summary below" />
                  <StatCard
                    label="High Priority"
                    value={formatNumber(filteredBarangayRows.filter(([, data]) => data.planning_priority === 'high').length)}
                    tone="rose"
                    hint="Barangays needing the strongest planning attention"
                  />
                  <StatCard
                    label="Children Covered"
                    value={formatNumber(filteredBarangayRows.reduce((sum, [, data]) => sum + (data.children_total || 0), 0))}
                    tone="green"
                    hint="Combined child population across filtered barangays"
                  />
                </div>
              </section>

              <section className="grid gap-6 xl:grid-cols-[1.35fr_0.95fr]">
                <div className="rounded-[26px] border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-slate-900">Barangay planning summary</h3>
                    <span className="text-sm text-slate-500">{filteredBarangayRows.length} barangays</span>
                  </div>
                  <div className="mt-5 overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-slate-100 text-left text-slate-600">
                        <tr>
                          <th className="rounded-l-2xl px-4 py-3 font-semibold">Barangay</th>
                          <th className="px-4 py-3 font-semibold">Total Pop.</th>
                          <th className="px-4 py-3 font-semibold">Children</th>
                          <th className="px-4 py-3 font-semibold">Under 5</th>
                          <th className="px-4 py-3 font-semibold">School Age</th>
                          <th className="px-4 py-3 font-semibold">Adolescents</th>
                          <th className="px-4 py-3 font-semibold">Vulnerable</th>
                          <th className="rounded-r-2xl px-4 py-3 font-semibold">Priority</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBarangayRows.map(([barangay, data]) => (
                          <tr key={barangay} className="border-b border-slate-100 last:border-b-0">
                            <td className="px-4 py-3 font-semibold text-slate-800">{barangay}</td>
                            <td className="px-4 py-3">{formatNumber(data.count)}</td>
                            <td className="px-4 py-3">{formatNumber(data.children_total)}</td>
                            <td className="px-4 py-3">{formatNumber(data.under_five_total)}</td>
                            <td className="px-4 py-3">{formatNumber(data.school_age_total)}</td>
                            <td className="px-4 py-3">{formatNumber(data.adolescent_total)}</td>
                            <td className="px-4 py-3">
                              {formatNumber((data.low_income_families || 0) + (data.persons_with_disability || 0) + (data.single_parent_households || 0))}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                                  data.planning_priority === 'high'
                                    ? 'bg-rose-100 text-rose-700'
                                    : data.planning_priority === 'medium'
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {data.planning_priority}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {filteredBarangayRows.length === 0 && (
                          <tr>
                            <td colSpan="8" className="px-4 py-6 text-center text-slate-500">
                              No barangays match the current filter.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-6">
                  <section className="rounded-[26px] border border-slate-200 bg-white p-6">
                    <h3 className="text-xl font-bold text-slate-900">Priority barangay rankings</h3>
                    <div className="mt-4 grid gap-4 xl:grid-cols-3">
                      <div className="rounded-[20px] border border-slate-100 bg-slate-50 p-4">
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">Highest Child Population</p>
                        <div className="mt-3 space-y-3">
                          {topChildrenBarangays.map(([barangay, data], index) => (
                            <div key={barangay} className="flex items-center justify-between rounded-2xl bg-white px-3 py-3">
                              <div>
                                <p className="text-sm font-semibold text-slate-800">{index + 1}. {barangay}</p>
                                <p className="text-xs text-slate-500">Children 0-17</p>
                              </div>
                              <p className="text-base font-bold text-sky-700">{formatNumber(data.children_total)}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="rounded-[20px] border border-slate-100 bg-slate-50 p-4">
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-700">Highest Under-Five Need</p>
                        <div className="mt-3 space-y-3">
                          {highestUnderFiveBarangays.map(([barangay, data], index) => (
                            <div key={barangay} className="flex items-center justify-between rounded-2xl bg-white px-3 py-3">
                              <div>
                                <p className="text-sm font-semibold text-slate-800">{index + 1}. {barangay}</p>
                                <p className="text-xs text-slate-500">Under five</p>
                              </div>
                              <p className="text-base font-bold text-amber-700">{formatNumber(data.under_five_total)}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="rounded-[20px] border border-slate-100 bg-slate-50 p-4">
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose-700">Highest Vulnerability Load</p>
                        <div className="mt-3 space-y-3">
                          {highestVulnerabilityBarangays.map(([barangay, data], index) => (
                            <div key={barangay} className="flex items-center justify-between rounded-2xl bg-white px-3 py-3">
                              <div>
                                <p className="text-sm font-semibold text-slate-800">{index + 1}. {barangay}</p>
                                <p className="text-xs text-slate-500">Low income + PWD + single parent</p>
                              </div>
                              <p className="text-base font-bold text-rose-700">
                                {formatNumber((data.low_income_families || 0) + (data.persons_with_disability || 0) + (data.single_parent_households || 0))}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-[26px] border border-slate-200 bg-white p-6">
                    <h3 className="text-xl font-bold text-slate-900">Executive planning brief</h3>
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div className="rounded-[18px] border border-slate-100 bg-slate-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Primary Target Area</p>
                        <p className="mt-2 text-xl font-bold text-slate-900">
                          {topChildrenBarangays[0]?.[0] || 'No target identified'}
                        </p>
                        <p className="mt-2 text-sm text-slate-600">
                          This barangay currently has the largest child population in the filtered view and should be considered first for program capacity review.
                        </p>
                      </div>
                      <div className="rounded-[18px] border border-slate-100 bg-slate-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Early Childhood Focus</p>
                        <p className="mt-2 text-xl font-bold text-slate-900">
                          {highestUnderFiveBarangays[0]?.[0] || 'No target identified'}
                        </p>
                        <p className="mt-2 text-sm text-slate-600">
                          Use this barangay for daycare, feeding, and early-childhood scheduling if CSWDO needs to phase implementation.
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 rounded-[18px] border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-900">
                      Recommended use: review the ranking cards first, apply a priority filter, then export the filtered table for your planning meeting or program proposal.
                    </div>
                  </section>

                  <section className="rounded-[26px] border border-slate-200 bg-white p-6">
                    <h3 className="text-xl font-bold text-slate-900">Age distribution</h3>
                    <div className="mt-4 space-y-3">
                      {ageRows.map(([key, data]) => (
                        <div key={key} className="rounded-[18px] border border-slate-100 bg-slate-50 p-4">
                          <div className="flex items-center justify-between">
                            <p className="font-semibold text-slate-800">{ageLabels[key] || key}</p>
                            <p className="text-sm text-slate-600">{formatNumber(data.count)} people</p>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                            <div className="h-full rounded-full bg-sky-600" style={{ width: `${Math.min(Number(data.percentage || 0), 100)}%` }} />
                          </div>
                          <p className="mt-2 text-xs text-slate-500">
                            {formatPercent(data.percentage)} of total population. {data.program_relevance}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="rounded-[26px] border border-slate-200 bg-white p-6">
                    <h3 className="text-xl font-bold text-slate-900">Resource outlook</h3>
                    <div className="mt-4 space-y-3 text-sm text-slate-700">
                      <div className="rounded-[18px] border border-slate-100 bg-slate-50 p-4">
                        <p className="font-semibold text-slate-800">Annual budget estimate</p>
                        <p className="mt-2 text-2xl font-bold text-emerald-700">{formatCurrency(budget.total_annual_budget)}</p>
                        <p className="mt-1 text-slate-500">Per capita annual estimate: {formatCurrency(budget.per_capita_annual)}</p>
                      </div>
                      <div className="rounded-[18px] border border-slate-100 bg-slate-50 p-4">
                        <p className="font-semibold text-slate-800">Required staff</p>
                        <p className="mt-2 text-2xl font-bold text-sky-700">{formatNumber(staffing.total_staff_required)}</p>
                        <p className="mt-1 text-slate-500">Staff-to-population ratio: {formatNumber(staffing.staff_to_population_ratio)} per 1,000 residents</p>
                      </div>
                    </div>
                  </section>
                </div>
              </section>

              <section className="grid gap-6 xl:grid-cols-2">
                <div className="rounded-[26px] border border-slate-200 bg-white p-6">
                  <h3 className="text-xl font-bold text-slate-900">Recommended interventions</h3>
                  <div className="mt-4 space-y-3">
                    {interventions.length > 0 ? (
                      interventions.map((item, index) => (
                        <div key={index} className="rounded-[18px] border border-slate-100 bg-slate-50 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold text-slate-800">{item.intervention}</p>
                              <p className="mt-1 text-sm text-slate-600">Target population: {formatNumber(item.target_population)}</p>
                            </div>
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                                item.urgency === 'high' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {item.urgency}
                            </span>
                          </div>
                          <p className="mt-2 text-sm text-slate-500">Estimated annual cost: {formatCurrency(item.estimated_cost?.annual_cost)}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-slate-500">No intervention priorities were generated for this dataset.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-[26px] border border-slate-200 bg-white p-6">
                  <h3 className="text-xl font-bold text-slate-900">Policy and program directions</h3>
                  <div className="mt-4 space-y-4 text-sm text-slate-700">
                    <div>
                      <p className="font-semibold text-slate-800">Immediate actions</p>
                      <div className="mt-2 space-y-2">
                        {(policyRecommendations.immediate_actions || []).map((item, index) => (
                          <div key={index} className="rounded-[16px] bg-slate-50 px-4 py-3">{item}</div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">Short-term programs</p>
                      <div className="mt-2 space-y-2">
                        {(policyRecommendations.short_term_programs || []).map((item, index) => (
                          <div key={index} className="rounded-[16px] bg-slate-50 px-4 py-3">{item}</div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">Monitoring indicators</p>
                      <div className="mt-2 space-y-2">
                        {(policyRecommendations.monitoring_indicators || []).map((item, index) => (
                          <div key={index} className="rounded-[16px] bg-slate-50 px-4 py-3">{item}</div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PopulationDataPage;
