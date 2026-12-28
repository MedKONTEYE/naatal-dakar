import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { PILLARS } from './homeData';
import { sectionContainer } from './homeStyles';

const HomePillars = ({ programmeName }) => (
  <section
    id="piliers"
    className="relative scroll-mt-24 overflow-hidden border-y border-emerald-950/[0.06] bg-white py-20 sm:py-28"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-40 top-0 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(14,138,95,0.08),transparent_65%)]"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -left-40 bottom-0 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(201,154,75,0.08),transparent_65%)]"
    />

    <div className={`relative ${sectionContainer}`}>
      <div className="mx-auto max-w-3xl text-center" data-reveal>
        <p className="section-eyebrow justify-center">
          <span className="h-px w-6 bg-naatal-green/50" aria-hidden="true" />
          Trois piliers, une même ambition
          <span className="h-px w-6 bg-naatal-green/50" aria-hidden="true" />
        </p>
        <h2 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-tight text-naatal-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
          Une action coordonnée pour{' '}
          <span className="font-serif font-medium italic text-naatal-green">
            transformer Dakar.
          </span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-[15.5px] leading-relaxed text-slate-600">
          {programmeName} réunit les acteurs et les données nécessaires pour agir sur
          l’environnement urbain, quartier par quartier.
        </p>
      </div>

      <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {PILLARS.map((pillar, index) => (
          <article
            key={pillar.id}
            data-reveal
            style={{ '--reveal-delay': `${index * 110}ms` }}
            className="group relative flex flex-col overflow-hidden rounded-[1.85rem] border border-emerald-950/[0.07] bg-[#FAFBF8] p-7 transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-950/[0.04] hover:bg-white hover:shadow-elevated sm:p-8"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gradient-to-br ${pillar.tone.wash} to-transparent opacity-70 blur-2xl transition-opacity duration-500 group-hover:opacity-100`}
            />
            <div
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 h-1.5 origin-left scale-x-0 bg-gradient-to-r ${pillar.tone.bar} transition-transform duration-500 group-hover:scale-x-100`}
            />

            <div className="relative flex items-start justify-between gap-4">
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-2xl ${pillar.tone.icon} transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105`}
              >
                <pillar.icon size={25} strokeWidth={1.9} />
              </span>
              <span
                aria-hidden="true"
                className={`font-display text-[3.4rem] font-extrabold leading-none tracking-tighter ${pillar.tone.ghost}`}
              >
                {pillar.number}
              </span>
            </div>

            <span
              className={`relative mt-6 inline-flex w-fit items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] ring-1 ring-inset ${pillar.tone.pill}`}
            >
              {pillar.tag}
            </span>

            <h3 className="relative mt-4 font-display text-[1.4rem] font-bold leading-snug tracking-tight text-naatal-ink">
              {pillar.title}
            </h3>
            <p className="relative mt-3 text-[15px] leading-relaxed text-slate-600">
              {pillar.description}
            </p>

            <ul className="relative mt-6 space-y-3 border-t border-dashed border-emerald-950/10 pt-6">
              {pillar.points.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 text-sm font-medium leading-snug text-slate-700"
                >
                  <CheckCircle2
                    size={18}
                    className={`mt-px shrink-0 ${pillar.tone.check}`}
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default HomePillars;
