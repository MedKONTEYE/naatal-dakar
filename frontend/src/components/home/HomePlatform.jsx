import React from 'react';
import { Activity, FileText, ShieldCheck } from 'lucide-react';
import { FEATURES } from './homeData';
import { sectionContainer } from './homeStyles';

const CHART_BARS = [46, 62, 54, 78, 70, 92];
const CHART_MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin'];

const PILLAR_PROGRESS = [
  { label: 'Reverdissement', value: 82, color: 'from-emerald-400 to-lime-300' },
  { label: 'Salubrité', value: 64, color: 'from-sky-400 to-cyan-300' },
  { label: 'Mobilisation', value: 76, color: 'from-amber-400 to-yellow-300' }
];

const HIGHLIGHTS = [
  { icon: Activity, label: 'Données en temps réel' },
  { icon: FileText, label: 'Rapports exportables' },
  { icon: ShieldCheck, label: 'Rôles sécurisés' }
];

const DashboardPreview = () => (
  <div className="relative mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#061E18]/90 p-4 sm:p-5">
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300">
          <Activity size={13} />
        </span>
        <span className="text-xs font-semibold text-emerald-50/80">
          Aperçu du tableau de bord
        </span>
      </div>
      <div className="flex items-center gap-1.5" aria-hidden="true">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/70" />
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/40" />
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/20" />
      </div>
    </div>

    <div className="mt-4 grid gap-4 sm:grid-cols-[1.15fr_0.85fr]">
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-emerald-50/55">
            Interventions par mois
          </span>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            Temps réel
          </span>
        </div>

        <div className="mt-5 flex h-28 items-end gap-2 sm:gap-2.5" aria-hidden="true">
          {CHART_BARS.map((height, index) => (
            <div key={CHART_MONTHS[index]} className="flex h-full flex-1 items-end">
              <div
                className="home-chart-bar w-full rounded-t-md bg-gradient-to-t from-emerald-600/70 to-emerald-300/90"
                style={{ height: `${height}%`, animationDelay: `${index * 80}ms` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-2 sm:gap-2.5" aria-hidden="true">
          {CHART_MONTHS.map((month) => (
            <span
              key={month}
              className="flex-1 text-center text-[9px] font-semibold uppercase tracking-wider text-emerald-50/50"
            >
              {month}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3.5 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
        {PILLAR_PROGRESS.map((item) => (
          <div key={item.label}>
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-50/65">
              <span>{item.label}</span>
              <span className="text-emerald-50/55">{item.value} %</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${item.color}`}
                style={{ width: `${item.value}%` }}
              />
            </div>
          </div>
        ))}
        <p className="text-[10px] leading-relaxed text-emerald-50/50">
          Aperçu indicatif de l’interface.
        </p>
      </div>
    </div>
  </div>
);

const HomePlatform = () => (
  <section
    id="fonctionnalites"
    className="relative scroll-mt-24 overflow-hidden bg-naatal-ink py-20 text-white sm:py-28"
  >
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="home-dots-dark home-dots-fade absolute inset-0 opacity-40" />
      <div className="absolute -left-32 -top-32 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(14,138,95,0.30),transparent_64%)]" />
      <div className="absolute -bottom-40 -right-24 h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(circle,rgba(163,230,53,0.14),transparent_64%)]" />
      <div className="absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-emerald-300/30 to-transparent" />
    </div>

    <div className={`relative ${sectionContainer}`}>
      <div className="max-w-3xl" data-reveal>
        <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300">
          <span className="h-px w-6 bg-emerald-300/50" aria-hidden="true" />
          La plateforme
        </p>
        <h2 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
          Tous les outils du programme, réunis en{' '}
          <span className="font-serif font-medium italic text-emerald-300">un seul espace.</span>
        </h2>
        <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-emerald-50/65">
          De la saisie des interventions sur le terrain jusqu’aux rapports de pilotage, la
          plateforme centralise les données du programme et les met à la disposition des équipes.
        </p>

        <ul className="mt-6 flex flex-wrap gap-2">
          {HIGHLIGHTS.map((item) => (
            <li
              key={item.label}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11.5px] font-semibold text-emerald-50/70"
            >
              <item.icon size={13} className="text-emerald-300" />
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-14 lg:grid-cols-6 lg:gap-5">
        {FEATURES.map((feature, index) => {
          const isMain = index === 0;
          const isLast = index === FEATURES.length - 1;
          return (
            <article
              key={feature.id}
              data-reveal
              style={{ '--reveal-delay': `${(index % 3) * 90}ms` }}
              className={`group relative overflow-hidden rounded-[1.65rem] border border-white/[0.08] bg-white/[0.04] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300/20 hover:bg-white/[0.06] sm:p-7 ${
                isMain ? 'sm:col-span-2 lg:col-span-4 lg:row-span-2' : 'lg:col-span-2'
              } ${isLast ? 'sm:col-span-2 lg:col-span-2' : ''}`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-emerald-400/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
              />

              <div className="relative flex items-start justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300 ring-1 ring-inset ring-emerald-300/20 transition-transform duration-300 group-hover:scale-105">
                  <feature.icon size={20} strokeWidth={1.9} />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-100/50">
                  {feature.tag}
                </span>
              </div>

              <h3
                className={`relative mt-5 font-display font-bold tracking-tight text-white ${
                  isMain ? 'text-xl sm:text-2xl' : 'text-lg'
                }`}
              >
                {feature.title}
              </h3>
              <p
                className={`relative mt-2 leading-relaxed text-emerald-50/65 ${
                  isMain ? 'max-w-xl text-[15px]' : 'text-sm'
                }`}
              >
                {feature.description}
              </p>

              {isMain && <DashboardPreview />}
            </article>
          );
        })}
      </div>
    </div>
  </section>
);

export default HomePlatform;
