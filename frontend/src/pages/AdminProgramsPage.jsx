import React, { useEffect, useState } from 'react';
import api from '../api';

const programDefinitions = [
  {
    id: 'feeding',
    title: 'Feeding Program',
    subtitle: 'Meal and nutrition support',
    description: 'Live feeding programs with automated day counting, progress monitoring, and scheduling alerts.',
    badge: 'FP',
    tone: 'from-orange-500 to-amber-500',
    type: 'feeding',
    filter: (program) => Boolean(program.id),
    buildItem: (program) => ({
      id: `feeding-${program.id}`,
      cdcName: program.cdc_name,
      barangay: program.barangay_name || 'Unassigned barangay',
      infoA: `Completed: ${program.metrics?.completed_feeding_days || 0} of 120 days`,
      infoB: `Remaining: ${program.metrics?.remaining_feeding_days || 0}`,
      infoC: `Estimated completion: ${program.metrics?.estimated_completion_date || 'TBD'}`,
      status: program.status === 'completed' ? 'Completed' : program.metrics?.missed_feeding_days > 0 ? 'Needs review' : 'Active',
    }),
  },
  {
    id: 'health',
    title: 'Health Services',
    subtitle: 'Checkups and child wellness',
    description: 'CDC centers that provide health-related services and coordination.',
    badge: 'HS',
    tone: 'from-sky-500 to-cyan-500',
    type: 'cdc',
    filter: (cdc) => Boolean(cdc.has_health_services),
    buildItem: (cdc) => ({
      id: `health-${cdc.id}`,
      cdcName: cdc.name,
      barangay: cdc.barangay_name || 'Unassigned barangay',
      infoA: `Enrollment: ${cdc.current_enrollment || 0}`,
      infoB: `Capacity: ${cdc.max_capacity || 0}`,
      infoC: cdc.operating_days ? `Schedule: ${cdc.operating_days}` : 'Schedule: Not set',
      status: cdc.is_accredited ? 'Accredited' : 'Needs review',
    }),
  },
  {
    id: 'infant-care',
    title: 'Infant Care',
    subtitle: 'Early support for younger children',
    description: 'CDC centers that offer infant care services.',
    badge: 'IC',
    tone: 'from-rose-500 to-pink-500',
    type: 'cdc',
    filter: (cdc) => Boolean(cdc.offers_infant_care),
    buildItem: (cdc) => ({
      id: `infant-${cdc.id}`,
      cdcName: cdc.name,
      barangay: cdc.barangay_name || 'Unassigned barangay',
      infoA: `Enrollment: ${cdc.current_enrollment || 0}`,
      infoB: `Capacity: ${cdc.max_capacity || 0}`,
      infoC: cdc.special_notes ? `Notes: ${cdc.special_notes}` : 'Notes: No notes added',
      status: cdc.is_accredited ? 'Accredited' : 'Needs review',
    }),
  },
  {
    id: 'toddler-care',
    title: 'Toddler Care',
    subtitle: 'Daily center-based toddler support',
    description: 'CDC centers that offer toddler care services.',
    badge: 'TC',
    tone: 'from-emerald-500 to-teal-500',
    type: 'cdc',
    filter: (cdc) => Boolean(cdc.offers_toddler_care),
    buildItem: (cdc) => ({
      id: `toddler-${cdc.id}`,
      cdcName: cdc.name,
      barangay: cdc.barangay_name || 'Unassigned barangay',
      infoA: `Enrollment: ${cdc.current_enrollment || 0}`,
      infoB: `Capacity: ${cdc.max_capacity || 0}`,
      infoC: cdc.operating_hours ? `Hours: ${cdc.operating_hours}` : 'Hours: Not set',
      status: cdc.is_accredited ? 'Accredited' : 'Needs review',
    }),
  },
  {
    id: 'preschool',
    title: 'Preschool Program',
    subtitle: 'School readiness and development',
    description: 'CDC centers offering preschool-level learning and care.',
    badge: 'PP',
    tone: 'from-indigo-500 to-blue-600',
    type: 'cdc',
    filter: (cdc) => Boolean(cdc.offers_preschool),
    buildItem: (cdc) => ({
      id: `preschool-${cdc.id}`,
      cdcName: cdc.name,
      barangay: cdc.barangay_name || 'Unassigned barangay',
      infoA: `Enrollment: ${cdc.current_enrollment || 0}`,
      infoB: `Capacity: ${cdc.max_capacity || 0}`,
      infoC: cdc.contact_number ? `Phone: ${cdc.contact_number}` : 'Phone: Not set',
      status: cdc.is_accredited ? 'Accredited' : 'Needs review',
    }),
  },
  {
    id: 'snp',
    title: 'Special Needs Program',
    subtitle: 'Barangay-based SNP monitoring',
    description: 'Barangays with active Special Needs Program records.',
    badge: 'SNP',
    tone: 'from-violet-500 to-fuchsia-500',
    type: 'snp',
    filter: (program) => Boolean(program.is_active),
    buildItem: (program) => ({
      id: `snp-${program.id}`,
      cdcName: program.barangay_name || 'Unnamed barangay',
      barangay: program.barangay_name || 'Unnamed barangay',
      infoA: `Children served: ${program.total_children || 0}`,
      infoB: `Sessions/week: ${program.sessions_per_week || 0}`,
      infoC: `Remaining children: ${program.remaining_children || 0}`,
      status: program.certificate_issued ? 'Certificate ready' : 'Active',
    }),
  },
];

function statusClasses(status) {
  const value = String(status || '').toLowerCase();

  if (value.includes('accredited') || value.includes('active') || value.includes('ready')) {
    return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  }

  if (value.includes('review')) {
    return 'bg-amber-50 text-amber-700 border border-amber-200';
  }

  return 'bg-slate-100 text-slate-700 border border-slate-200';
}

function AdminProgramsPage() {
  const [cdcs, setCdcs] = useState([]);
  const [snpPrograms, setSnpPrograms] = useState([]);
  const [feedingPrograms, setFeedingPrograms] = useState([]);
  const [programCards, setProgramCards] = useState([]);
  const [activeProgramId, setActiveProgramId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadPrograms() {
      setLoading(true);
      setError('');
      setWarning('');

      try {
        const [cdcRes, snpRes, feedingRes] = await Promise.allSettled([
          api.get('/cdcs/'),
          api.get('/snps/'),
          api.get('/feeding-programs/'),
        ]);

        if (!isMounted) {
          return;
        }

        if (cdcRes.status !== 'fulfilled') {
          throw cdcRes.reason;
        }

        if (snpRes.status !== 'fulfilled') {
          throw snpRes.reason;
        }

        const nextCdcs = Array.isArray(cdcRes.value.data) ? cdcRes.value.data : [];
        const nextSnps = Array.isArray(snpRes.value.data) ? snpRes.value.data : [];
        const nextFeedingPrograms = feedingRes.status === 'fulfilled' && Array.isArray(feedingRes.value.data)
          ? feedingRes.value.data
          : [];

        setCdcs(nextCdcs);
        setSnpPrograms(nextSnps);
        setFeedingPrograms(nextFeedingPrograms);

        if (feedingRes.status !== 'fulfilled') {
          console.log('Feeding programs unavailable:', feedingRes.reason);
          setWarning('Feeding program records are temporarily unavailable. Other program data is still loaded.');
        }
      } catch (err) {
        if (!isMounted) {
          return;
        }

        console.log(err);
        setError('Failed to load program data.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadPrograms();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const cards = programDefinitions.map((definition) => {
      const source = definition.type === 'snp'
        ? snpPrograms
        : definition.type === 'feeding'
          ? feedingPrograms
          : cdcs;
      const matchingRecords = source.filter(definition.filter);
      const items = matchingRecords.map(definition.buildItem);
      const barangayCount = new Set(items.map((item) => item.barangay)).size;

      return {
        ...definition,
        items,
        count: items.length,
        barangayCount,
      };
    });

    setProgramCards(cards);

    if (!cards.length) {
      setActiveProgramId('');
      return;
    }

    const currentStillExists = cards.some((card) => card.id === activeProgramId);
    if (!currentStillExists) {
      setActiveProgramId(cards[0].id);
    }
  }, [activeProgramId, cdcs, feedingPrograms, snpPrograms]);

  const activeProgram =
    programCards.find((program) => program.id === activeProgramId) ||
    programCards[0] ||
    null;

  const totalVisiblePrograms = programCards.filter((program) => program.count > 0).length;

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Program Navigation</p>
            <h1 className="mt-3 text-3xl font-bold text-slate-900">CSWDO Programs by Barangay and CDC</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
              Click any program card below to open the list of barangays and centers handling that service.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-3xl bg-slate-50 px-5 py-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Programs with records</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? '...' : totalVisiblePrograms}
              </p>
            </div>
            <div className="rounded-3xl bg-slate-50 px-5 py-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Centers and barangays</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? '...' : cdcs.length + snpPrograms.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Programs</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">Clickable program cards</h2>
            </div>
            <div className="rounded-2xl bg-sky-50 px-4 py-2 text-sm font-semibold text-[#0f4b94]">
              {loading ? 'Loading...' : `${programCards.length} categories`}
            </div>
          </div>

          {error ? (
            <div className="mt-6 rounded-3xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          {warning ? (
            <div className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-700">
              {warning}
            </div>
          ) : null}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {programCards.map((program) => (
              <button
                key={program.id}
                type="button"
                onClick={() => setActiveProgramId(program.id)}
                className={`relative overflow-hidden rounded-[24px] border p-5 text-left transition ${
                  activeProgramId === program.id
                    ? 'border-[#0f4b94] bg-blue-50 shadow-lg'
                    : 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-md'
                }`}
              >
                <div className={`absolute inset-x-0 top-0 h-24 bg-gradient-to-r ${program.tone}`} />
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-white/90">{program.subtitle}</p>
                    <h3 className="mt-2 text-xl font-semibold text-white">{program.title}</h3>
                  </div>
                  <div className="flex h-14 min-w-14 items-center justify-center rounded-2xl bg-white/20 px-3 text-sm font-bold text-white">
                    {program.badge}
                  </div>
                </div>

                <div className="relative mt-20 space-y-3">
                  <p className="text-sm leading-6 text-slate-600">{program.description}</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {program.count} records
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {program.barangayCount} barangays
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Selected Program</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">
                {activeProgram ? activeProgram.title : 'No program selected'}
              </h2>
            </div>
            {activeProgram ? (
              <div className="rounded-2xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
                {activeProgram.count} records
              </div>
            ) : null}
          </div>

          <p className="mt-4 text-sm leading-6 text-slate-600">
            {activeProgram
              ? activeProgram.description
              : 'Program records will appear here when data is available.'}
          </p>

          <div className="mt-6 space-y-4">
            {!loading && activeProgram && activeProgram.items.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                No barangay or CDC records were found for this program yet.
              </div>
            ) : null}

            {activeProgram?.items.map((item) => (
              <article
                key={item.id}
                className="rounded-[24px] border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{item.cdcName}</h3>
                    <p className="mt-1 text-xs uppercase tracking-[0.22em] text-slate-500">
                      {item.barangay}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses(item.status)}`}>
                    {item.status}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Info 1</p>
                    <p className="mt-2 text-sm font-medium text-slate-800">{item.infoA}</p>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Info 2</p>
                    <p className="mt-2 text-sm font-medium text-slate-800">{item.infoB}</p>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3 shadow-sm sm:col-span-3 lg:col-span-1">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Info 3</p>
                    <p className="mt-2 text-sm font-medium text-slate-800">{item.infoC}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default AdminProgramsPage;
