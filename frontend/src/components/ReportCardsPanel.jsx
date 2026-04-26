import React from 'react';

function badgeClasses(report) {
  if (report.is_complete && report.is_on_time) {
    return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  }

  if (!report.is_complete) {
    return 'bg-amber-50 text-amber-700 border border-amber-200';
  }

  return 'bg-slate-100 text-slate-700 border border-slate-200';
}

function badgeLabel(report) {
  if (report.is_complete && report.is_on_time) {
    return 'Complete and on time';
  }

  if (!report.is_complete) {
    return 'Pending completion';
  }

  return 'Submitted';
}

function formatDate(value) {
  if (!value) {
    return 'Unknown date';
  }

  return new Date(value).toLocaleString();
}

function ReportCardsPanel({
  title,
  description,
  reports,
  activeReportId,
  onSelect,
  emptyMessage,
  countLabel = 'submissions',
}) {
  const activeReport = reports.find((report) => report.id === activeReportId) || reports[0] || null;

  return (
    <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
      <div className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">{title}</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">Clickable submitted reports</h2>
            {description ? (
              <p className="mt-2 text-sm text-slate-500">{description}</p>
            ) : null}
          </div>
          <div className="rounded-2xl bg-sky-50 px-4 py-2 text-sm font-semibold text-[#0f4b94]">
            {reports.length} {countLabel}
          </div>
        </div>

        {reports.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            {emptyMessage}
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {reports.map((report) => (
              <button
                key={report.id}
                type="button"
                onClick={() => onSelect(report.id)}
                className={`rounded-[24px] border p-5 text-left transition ${
                  activeReport?.id === report.id
                    ? 'border-[#0f4b94] bg-blue-50 shadow-lg'
                    : 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-md'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{report.report_type_label}</p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900">{report.title || report.report_type_label}</h3>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeClasses(report)}`}>
                    {report.quarter ? `Q${report.quarter}` : 'File'}
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <p><span className="font-semibold text-slate-700">CDC:</span> {report.cdc_name}</p>
                  <p><span className="font-semibold text-slate-700">Barangay:</span> {report.barangay_name}</p>
                  <p><span className="font-semibold text-slate-700">Status:</span> {report.submission_status || badgeLabel(report)}</p>
                  <p><span className="font-semibold text-slate-700">Submitted:</span> {formatDate(report.submitted_on)}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">History Detail</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900">
          {activeReport ? activeReport.title || activeReport.report_type_label : 'No report selected'}
        </h2>

        {!activeReport ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            Select a submitted report card to view its details and history.
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeClasses(activeReport)}`}>
                {badgeLabel(activeReport)}
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {activeReport.report_type_label}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">CDC</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{activeReport.cdc_name}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Barangay</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{activeReport.barangay_name}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Reporting Period</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">Q{activeReport.quarter} {activeReport.year}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Submitted By</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{activeReport.submitted_by_name}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Deadline</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {activeReport.deadline_date ? new Date(activeReport.deadline_date).toLocaleDateString() : 'Not available'}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Submission Status</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{activeReport.submission_status || badgeLabel(activeReport)}</p>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Submission Summary</p>
              <p className="mt-3 text-sm leading-6 text-slate-700">
                {activeReport.summary || 'No additional summary was saved for this report.'}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Attached Files</p>
              {activeReport.attachment_url || activeReport.pdf_attachment_url ? (
                <div className="mt-3 space-y-3">
                  {activeReport.pdf_attachment_url ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                        {activeReport.pdf_attachment_name || 'Generated PDF'}
                      </span>
                      <a
                        href={activeReport.pdf_attachment_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        Open PDF
                      </a>
                    </div>
                  ) : null}

                  {activeReport.attachment_url ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        {activeReport.attachment_name || 'Generated HTML'}
                      </span>
                      <a
                        href={activeReport.attachment_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Open HTML
                      </a>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">No file was attached to this submission.</p>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Submitted On</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{formatDate(activeReport.submitted_on)}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default ReportCardsPanel;
