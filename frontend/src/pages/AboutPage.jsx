import React from 'react';

const focusFlow = [
  {
    step: '01',
    title: 'CSWDO in Lucena City',
    description:
      'CSWDO helps deliver social welfare and development services for children, families, and vulnerable sectors across the city.',
    accent: 'from-[#0f2a6b] to-[#123b8f]',
  },
  {
    step: '02',
    title: 'Daycare and Child Development',
    description:
      'Daycare centers are part of that mission by giving young children safe, guided, and development-focused early learning support.',
    accent: 'from-[#d2242a] to-[#f24a2f]',
  },
  {
    step: '03',
    title: 'This Decision Support System',
    description:
      'The platform helps CSWDO manage records, monitor centers, review standards, and plan improvements with clearer data.',
    accent: 'from-[#f4b400] to-[#f59e0b]',
  },
];

const capabilityCards = [
  {
    tag: 'Records',
    title: 'Organize daycare information in one place',
    description:
      'Keep center profiles, enrollment, staffing, curriculum evidence, health and safety records, and supporting documents in a more structured system.',
  },
  {
    tag: 'Monitoring',
    title: 'Track what each center needs',
    description:
      'Review compliance, operational readiness, report submissions, and center conditions without relying only on scattered paper files or manual follow-up.',
  },
  {
    tag: 'Analytics',
    title: 'See gaps across barangays',
    description:
      'Use benchmark views, maps, and planning dashboards to understand service pressure, unmet need, and where daycare support should be strengthened.',
  },
  {
    tag: 'Planning',
    title: 'Support better city decisions',
    description:
      'Turn everyday daycare data into clearer guidance for accreditation, expansion, staffing review, and improvement planning.',
  },
];

const valueCards = [
  {
    title: 'For CSWDO staff',
    description:
      'A cleaner workspace for supervision, documentation, and program review.',
  },
  {
    title: 'For daycare centers',
    description:
      'A clearer way to present records, progress, and center readiness.',
  },
  {
    title: 'For planning and leadership',
    description:
      'A stronger basis for service allocation, gap analysis, and policy decisions.',
  },
];

function AboutPage() {
  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[30px] border border-white/80 bg-white shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="relative overflow-hidden bg-[linear-gradient(145deg,#0f2a6b_0%,#123b8f_48%,#0f4b94_100%)] px-8 py-10 text-white sm:px-10">
            <div className="absolute -left-16 top-8 h-48 w-48 rounded-full bg-white/8 blur-3xl" />
            <div className="absolute bottom-0 right-0 h-56 w-56 rounded-full bg-[#f4b400]/20 blur-3xl" />

            <div className="relative z-10 max-w-3xl">
              <p className="text-sm uppercase tracking-[0.24em] text-sky-100">About Us</p>
              <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
                Supporting daycare service management for CSWDO Lucena City
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-blue-100">
                This platform brings together the work of social welfare, child development, and city-level daycare
                planning into one more organized digital workspace.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-[22px] border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                  <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Mission</p>
                  <p className="mt-2 text-lg font-semibold">Support children and families</p>
                </div>
                <div className="rounded-[22px] border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                  <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Focus</p>
                  <p className="mt-2 text-lg font-semibold">Daycare and center readiness</p>
                </div>
                <div className="rounded-[22px] border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                  <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Purpose</p>
                  <p className="mt-2 text-lg font-semibold">Better records, planning, and decisions</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative flex items-center justify-center bg-[radial-gradient(circle_at_top,_#ffffff_0%,_#f8fafc_55%,_#eaf2ff_100%)] p-8 sm:p-10">
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,42,107,0.03),rgba(15,75,148,0.08))]" />
            <div className="relative z-10 rounded-[32px] border border-slate-200 bg-white/95 p-5 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.35)]">
              <img
                src="/cswdo_logo.jpg"
                alt="CSWDO Lucena City logo"
                className="h-56 w-56 rounded-full object-cover sm:h-72 sm:w-72"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[30px] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="max-w-4xl">
          <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Who We Serve</p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">From social welfare to early childhood support</h2>
          <p className="mt-5 text-base leading-8 text-slate-600">
            The City Social Welfare and Development Office in Lucena City helps lead local social welfare and
            development work for people and communities that need public support, protection, and assistance. In
            practical terms, this means helping connect children, families, and vulnerable groups to programs,
            services, guidance, and community-based interventions that improve wellbeing and social protection.
          </p>
          <p className="mt-4 text-base leading-8 text-slate-600">
            Daycare is one of the most important parts of that local mission. Child Development Centers help create safe
            and supportive spaces where young children can learn, grow, and build readiness for later education while
            families and barangays receive a stronger community support structure around early childhood care.
          </p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {focusFlow.map((item) => (
            <article key={item.step} className="relative overflow-hidden rounded-[24px] border border-slate-200 bg-slate-50 p-5">
              <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${item.accent}`} />
              <div className="flex items-center gap-3">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${item.accent} text-sm font-bold text-white`}>
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
              </div>
              <p className="mt-4 text-sm leading-7 text-slate-600">{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-[30px] border border-sky-100 bg-[linear-gradient(135deg,_#f8fdff_0%,_#eef7ff_48%,_#f8fafc_100%)] shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="grid gap-0 xl:grid-cols-[1.05fr_0.95fr]">
          <div className="p-8 sm:p-10">
            <p className="text-sm uppercase tracking-[0.24em] text-sky-700">What This System Can Do</p>
            <h2 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
              A better digital workspace for daycare oversight and planning
            </h2>
            <p className="mt-5 max-w-3xl text-base leading-8 text-slate-600">
              This system was created to help CSWDO Lucena City manage daycare-related information more clearly and use
              that information to support action. It is designed not only as a storage tool, but as a decision support
              platform that helps users monitor center conditions, review standards, understand barangay-level need,
              and plan improvements based on organized data.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {capabilityCards.map((card) => (
                <article key={card.title} className="rounded-[24px] border border-white/80 bg-white/90 p-5 shadow-sm">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#0f4b94]">{card.tag}</p>
                  <h3 className="mt-2 text-xl font-semibold text-slate-900">{card.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{card.description}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="relative flex items-center bg-[linear-gradient(180deg,#0f2a6b_0%,#123b8f_48%,#0f4b94_100%)] p-8 text-white sm:p-10">
            <div className="absolute left-8 top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute bottom-10 right-10 h-40 w-40 rounded-full bg-[#f4b400]/20 blur-3xl" />

            <div className="relative z-10 w-full">
              <div className="rounded-[28px] border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
                <p className="text-sm uppercase tracking-[0.22em] text-blue-100">System Value</p>
                <h3 className="mt-3 text-2xl font-bold">Why this matters for daycare in Lucena City</h3>
                <p className="mt-4 text-sm leading-7 text-blue-100">
                  Better records lead to better visibility. Better visibility supports better supervision, stronger
                  compliance review, clearer planning, and more informed decisions for children and communities.
                </p>

                <div className="mt-6 space-y-3">
                  {valueCards.map((card) => (
                    <div key={card.title} className="rounded-[20px] border border-white/10 bg-white/10 px-4 py-4">
                      <p className="font-semibold text-white">{card.title}</p>
                      <p className="mt-2 text-sm leading-6 text-blue-100">{card.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[30px] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div className="flex justify-center lg:justify-start">
            <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-4 shadow-sm">
              <img
                src="/cswdo_logo.jpg"
                alt="CSWDO Lucena City seal"
                className="h-40 w-40 rounded-full object-cover"
              />
            </div>
          </div>

          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Closing Note</p>
            <h2 className="mt-3 text-3xl font-bold text-slate-900">Built to help people work better for children</h2>
            <p className="mt-4 text-base leading-8 text-slate-600">
              At its core, this platform supports the people behind daycare service delivery: CSWDO staff, center
              workers, supervisors, and planners. By making information easier to organize, review, and analyze, the
              system helps keep the focus on improving daycare services and strengthening support for young children in
              Lucena City.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
