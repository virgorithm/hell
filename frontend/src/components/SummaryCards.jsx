import React from 'react';

export default function SummaryCards({ data, loading }) {
  const cards = [
    { label: 'Total Daycare Centers', value: data.totalCdcs, tone: 'bg-white text-slate-900 border-slate-200', accent: 'text-[#0f4b94]' },
    { label: 'Total Children Age 3-5', value: data.totalChildren, tone: 'bg-white text-slate-900 border-slate-200', accent: 'text-[#0f4b94]' },
    { label: 'Covered Barangays', value: data.totalBarangays, tone: 'bg-white text-slate-900 border-slate-200', accent: 'text-[#0f4b94]' },
    { label: 'Average Score', value: `${Number(data.avgPerformance || 0).toFixed(1)}%`, tone: 'bg-white text-slate-900 border-slate-200', accent: 'text-[#0f4b94]' },
  ];

  return (
    <div className="grid gap-4 mb-6 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className={`rounded-[24px] border p-5 shadow-[0_18px_50px_-35px_rgba(15,23,42,0.3)] ${card.tone}`}>
          <h2 className={`text-sm font-semibold uppercase tracking-[0.22em] ${card.accent}`}>{card.label}</h2>
          <p className="mt-4 text-4xl font-bold">
            {loading ? '...' : card.value}
          </p>
        </div>
      ))}
    </div>
  );
}
