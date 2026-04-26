import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import LogoutButton from '../components/LogoutButton';
import api from '../api';
import NotificationHighlights from '../components/NotificationHighlights';

const expectedColumns = ['name', 'age', 'gender', 'barangay'];

function CHODashboard() {
  const [file, setFile] = useState(null);
  const [ageRange, setAgeRange] = useState('0-4');
  const [isUploading, setIsUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploads, setUploads] = useState([]);
  const [loadingUploads, setLoadingUploads] = useState(true);
  const [error, setError] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    fetchUploads();
  }, []);

  const fetchUploads = async () => {
    try {
      setLoadingUploads(true);
      const response = await api.get('/population-data/');
      setUploads(response.data || []);
      setError('');
    } catch (uploadError) {
      console.error('Failed to fetch uploads:', uploadError);
      setError('Unable to load your submitted population files.');
    } finally {
      setLoadingUploads(false);
    }
  };

  const handleFileChange = async (event) => {
    const nextFile = event.target.files[0] || null;
    setFile(nextFile);
    setPreviewData(null);
    setPreviewError('');

    if (!nextFile) {
      return;
    }

    setPreviewLoading(true);
    try {
      const previewFormData = new FormData();
      previewFormData.append('data_file', nextFile);
      const response = await api.post('/population-data/preview_upload/', previewFormData);
      setPreviewData(response.data);
    } catch (previewUploadError) {
      console.error('Preview failed:', previewUploadError);
      const detail = previewUploadError?.response?.data;
      setPreviewError(detail?.error || 'Unable to preview the selected file.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!file || !title.trim()) {
      alert('Please provide a title and select a file.');
      return;
    }

    if (previewData?.missing_required_columns?.length) {
      alert(`Please fix the file first. Missing required columns: ${previewData.missing_required_columns.join(', ')}`);
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('data_file', file);
      formData.append(
        'data_payload',
        JSON.stringify({
          age_range: ageRange,
          file_name: file.name,
          file_size: file.size,
          file_type: file.type || 'unknown',
          expected_columns: expectedColumns,
          uploaded_at: new Date().toISOString(),
        })
      );

      await api.post('/population-data/', formData);

      alert('Population data sent to City Planning successfully.');
      setFile(null);
      setTitle('');
      setDescription('');
      setPreviewData(null);
      setPreviewError('');
      const input = document.getElementById('file-upload');
      if (input) {
        input.value = '';
      }
      await fetchUploads();
    } catch (uploadError) {
      console.error('Upload failed:', uploadError);
      const detail = uploadError?.response?.data;
      if (typeof detail === 'string') {
        alert(detail);
      } else if (detail?.data_file?.[0]) {
        alert(detail.data_file[0]);
      } else if (detail?.data_payload?.[0]) {
        alert(detail.data_payload[0]);
      } else {
        alert('Failed to send data. Please review the file format and try again.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const stats = useMemo(() => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const filesThisMonth = uploads.filter((item) => {
      const submitted = new Date(item.submitted_on);
      return submitted.getMonth() === currentMonth && submitted.getFullYear() === currentYear;
    }).length;

    return {
      totalUploads: uploads.length,
      filesThisMonth,
      lastUpload: uploads[0]?.submitted_on || null,
      sentToCswdo: uploads.filter((item) => item.status === 'sent_to_cswdo' || item.status === 'received_by_cswdo').length,
    };
  }, [uploads]);

  const fileSummary = useMemo(() => {
    if (!file) {
      return null;
    }
    return {
      name: file.name,
      size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
      type: file.name.split('.').pop()?.toUpperCase() || 'Unknown',
    };
  }, [file]);

  const statusTone = (status) => {
    switch (status) {
      case 'submitted':
        return 'bg-amber-100 text-amber-800';
      case 'received':
        return 'bg-sky-100 text-sky-800';
      case 'sent_to_cswdo':
        return 'bg-violet-100 text-violet-800';
      case 'received_by_cswdo':
        return 'bg-emerald-100 text-emerald-800';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.14),_transparent_34%),linear-gradient(135deg,_#eff6ff_0%,_#eef2ff_42%,_#f8fafc_100%)] p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-slate-900">City Health Office</h1>
            <p className="mt-2 text-lg text-slate-600">Population data intake and submission tracking for planning and CSWDO analytics</p>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/cho/profile" className="hidden rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:inline-flex">
              My Profile
            </Link>
            <LogoutButton />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-[24px] border border-blue-200 bg-blue-50 p-5 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">Total Uploads</p>
            <p className="mt-3 text-3xl font-bold text-blue-800">{stats.totalUploads}</p>
            <p className="mt-2 text-sm text-slate-600">Population files submitted by this CHO account</p>
          </div>
          <div className="rounded-[24px] border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">This Month</p>
            <p className="mt-3 text-3xl font-bold text-emerald-800">{stats.filesThisMonth}</p>
            <p className="mt-2 text-sm text-slate-600">Files submitted during the current month</p>
          </div>
          <div className="rounded-[24px] border border-violet-200 bg-violet-50 p-5 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-700">Forwarded</p>
            <p className="mt-3 text-3xl font-bold text-violet-800">{stats.sentToCswdo}</p>
            <p className="mt-2 text-sm text-slate-600">Files already moved onward in the workflow</p>
          </div>
          <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Last Upload</p>
            <p className="mt-3 text-lg font-bold text-slate-900">
              {stats.lastUpload ? new Date(stats.lastUpload).toLocaleDateString() : 'No uploads yet'}
            </p>
            <p className="mt-2 text-sm text-slate-600">Most recent submission date</p>
          </div>
        </div>

        <div className="mt-6">
          <NotificationHighlights title="CHO Attention Now" compact />
        </div>

        <div className="mt-8 grid gap-8 xl:grid-cols-[1.35fr_0.9fr]">
          <div className="space-y-8">
            <section className="rounded-[28px] border border-white/80 bg-white/95 p-8 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
              <div className="flex items-start gap-4">
                <div className="rounded-full bg-blue-600 p-3 text-white">
                  <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Upload population data</h2>
                  <p className="mt-1 text-sm text-slate-600">Submit structured child and household records so City Planning and CSWDO can generate better barangay analysis.</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Data Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="e.g., Q2 2026 Population Data - Cluster 1"
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Description</label>
                  <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Add context such as barangays covered, quarter, age focus, or data source notes."
                    rows={4}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Age Range Focus</label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-4 text-sm transition ${ageRange === '0-4' ? 'border-blue-500 bg-blue-50 text-blue-900' : 'border-slate-300 bg-white text-slate-700'}`}>
                      <input type="radio" value="0-4" checked={ageRange === '0-4'} onChange={(event) => setAgeRange(event.target.value)} className="h-4 w-4" />
                      <span>
                        <strong>0-4 years</strong>
                        <span className="block text-xs text-slate-500">General early childhood upload</span>
                      </span>
                    </label>
                    <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-4 text-sm transition ${ageRange === '2-4' ? 'border-blue-500 bg-blue-50 text-blue-900' : 'border-slate-300 bg-white text-slate-700'}`}>
                      <input type="radio" value="2-4" checked={ageRange === '2-4'} onChange={(event) => setAgeRange(event.target.value)} className="h-4 w-4" />
                      <span>
                        <strong>2-4 years</strong>
                        <span className="block text-xs text-slate-500">Useful for daycare and SNP planning</span>
                      </span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">Data File</label>
                  <div className="rounded-[24px] border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-blue-400 hover:bg-blue-50/40">
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={handleFileChange}
                      className="hidden"
                      id="file-upload"
                      required
                    />
                    <label htmlFor="file-upload" className="cursor-pointer">
                      <svg className="mx-auto mb-4 h-12 w-12 text-slate-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                        <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <p className="text-base font-semibold text-slate-700">{file ? file.name : 'Click to choose a CSV or Excel file'}</p>
                      <p className="mt-1 text-sm text-slate-500">Accepted formats: `.csv`, `.xlsx`, `.xls` up to 10MB</p>
                    </label>
                  </div>
                </div>

                {fileSummary && (
                  <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-5">
                    <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Selected File Summary</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Filename</p>
                        <p className="mt-1 text-sm font-medium text-slate-700">{fileSummary.name}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Type</p>
                        <p className="mt-1 text-sm font-medium text-slate-700">{fileSummary.type}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Size</p>
                        <p className="mt-1 text-sm font-medium text-slate-700">{fileSummary.size}</p>
                      </div>
                    </div>
                  </div>
                )}

                {(previewLoading || previewError || previewData) && (
                  <div className="rounded-[22px] border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">File Preview Check</p>
                        <p className="mt-1 text-sm text-slate-600">This preview is generated from the actual uploaded file before submission.</p>
                      </div>
                      {previewLoading && <span className="text-sm font-semibold text-blue-600">Checking file...</span>}
                    </div>

                    {previewError && (
                      <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                        {previewError}
                      </div>
                    )}

                    {previewData && (
                      <div className="mt-4 space-y-4">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="rounded-2xl bg-slate-50 px-4 py-3">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Row Count</p>
                            <p className="mt-1 text-lg font-bold text-slate-800">{previewData.row_count}</p>
                          </div>
                          <div className="rounded-2xl bg-slate-50 px-4 py-3">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Detected Columns</p>
                            <p className="mt-1 text-lg font-bold text-slate-800">{previewData.column_count}</p>
                          </div>
                          <div className={`rounded-2xl px-4 py-3 ${previewData.missing_required_columns?.length ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Required Fields</p>
                            <p className="mt-1 text-lg font-bold text-slate-800">
                              {previewData.missing_required_columns?.length ? 'Incomplete' : 'Complete'}
                            </p>
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Detected Header Columns</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {(previewData.detected_columns || []).map((column) => (
                              <span key={column} className="rounded-full bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
                                {column}
                              </span>
                            ))}
                          </div>
                        </div>

                        {previewData.missing_required_columns?.length > 0 && (
                          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                            Missing required columns: {previewData.missing_required_columns.join(', ')}
                          </div>
                        )}

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Sample Rows</p>
                          <div className="mt-2 overflow-x-auto rounded-2xl border border-slate-200">
                            <table className="min-w-full text-sm">
                              <thead className="bg-slate-100 text-left text-slate-600">
                                <tr>
                                  {(previewData.detected_columns || []).map((column) => (
                                    <th key={column} className="px-4 py-3 font-semibold">{column}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {(previewData.preview_rows || []).map((row, index) => (
                                  <tr key={index} className="border-t border-slate-100">
                                    {(previewData.detected_columns || []).map((column) => (
                                      <td key={`${index}-${column}`} className="px-4 py-3 text-slate-700">
                                        {String(row[column] ?? '')}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!file || isUploading || previewLoading || Boolean(previewData?.missing_required_columns?.length)}
                  className="flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 font-semibold text-white transition hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isUploading ? 'Sending...' : 'Send to City Planning'}
                </button>
              </form>
            </section>

            <section className="rounded-[28px] border border-white/80 bg-white/95 p-8 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
              <h2 className="text-2xl font-bold text-slate-900">Submission history</h2>
              <p className="mt-1 text-sm text-slate-600">Track what has already been submitted and where it is in the workflow.</p>

              {error && <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

              <div className="mt-5 space-y-4">
                {loadingUploads && <p className="text-sm text-slate-500">Loading your submitted files...</p>}

                {!loadingUploads && uploads.length === 0 && (
                  <div className="rounded-[22px] border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                    <p className="text-lg font-semibold text-slate-700">No uploads yet</p>
                    <p className="mt-2 text-sm text-slate-500">Your submitted population files will appear here after the first upload.</p>
                  </div>
                )}

                {!loadingUploads &&
                  uploads.map((item) => (
                    <div key={item.id} className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-5">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                          <p className="mt-1 text-sm text-slate-600">
                            Submitted on {new Date(item.submitted_on).toLocaleDateString()} | Age range: {item.data_payload?.age_range || 'Not specified'}
                          </p>
                          <p className="mt-1 text-sm text-slate-500">{item.description || 'No description provided.'}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${statusTone(item.status)}`}>
                            {(item.status || 'submitted').replaceAll('_', ' ')}
                          </span>
                          {item.data_file && (
                            <a
                              href={item.data_file}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              View file
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          </div>

          <div className="space-y-8">
            <section className="rounded-[28px] border border-white/80 bg-white/95 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
              <h3 className="text-xl font-bold text-slate-900">Required data structure</h3>
              <p className="mt-2 text-sm text-slate-600">These columns make the analytics more accurate and reduce the chance of failed processing.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {expectedColumns.map((column) => (
                  <span key={column} className="rounded-full bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
                    {column}
                  </span>
                ))}
              </div>
              <div className="mt-4 rounded-[20px] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                Recommended optional columns: `disability`, `single_parent`, `income_level`, `enrolled`, `household_size`.
              </div>
            </section>

            <section className="rounded-[28px] border border-white/80 bg-white/95 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
              <h3 className="text-xl font-bold text-slate-900">Upload checklist</h3>
              <div className="mt-4 space-y-3 text-sm text-slate-700">
                <div className="rounded-[18px] bg-slate-50 px-4 py-3">Use one row per resident or child record.</div>
                <div className="rounded-[18px] bg-slate-50 px-4 py-3">Make sure `age` is numeric and `barangay` names are spelled consistently.</div>
                <div className="rounded-[18px] bg-slate-50 px-4 py-3">Avoid merged cells, decorative headers, and blank rows at the top of the file.</div>
                <div className="rounded-[18px] bg-slate-50 px-4 py-3">Add optional vulnerability fields if available so CSWDO can plan better interventions.</div>
              </div>
            </section>

            <section className="rounded-[28px] border border-white/80 bg-white/95 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
              <h3 className="text-xl font-bold text-slate-900">Workflow guide</h3>
              <div className="mt-4 space-y-4">
                <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Step 1</p>
                  <p className="mt-1 font-semibold text-slate-800">CHO uploads validated population file</p>
                  <p className="mt-1 text-sm text-slate-600">Provide a clear title and context so City Planning understands coverage and timing.</p>
                </div>
                <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Step 2</p>
                  <p className="mt-1 font-semibold text-slate-800">City Planning reviews and forwards to CSWDO</p>
                  <p className="mt-1 text-sm text-slate-600">The file is checked, received, and then sent onward for analysis.</p>
                </div>
                <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Step 3</p>
                  <p className="mt-1 font-semibold text-slate-800">CSWDO generates barangay analytics</p>
                  <p className="mt-1 text-sm text-slate-600">The uploaded rows become planning summaries, priority lists, and intervention insights.</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CHODashboard;
