import React from 'react';
import { Leaf, Trash2, TreePine, UserCheck, Users } from 'lucide-react';
import { sectionContainer } from './homeStyles';

const formatNumber = (value) =>
  new Intl.NumberFormat('fr-FR').format(Math.max(0, Number(value) || 0));

const HomeObjectives = ({ objectifs, loading }) => {
  if (!objectifs && !loading) return null;

  const items = objectifs
    ? [
        {
          icon: TreePine,
          value: formatNumber(objectifs.arbres),
          label: 'arbres à planter',
          tone: 'bg-emerald-50 text-emerald-700',
          bar: 'bg-emerald-500'
        },
        {
          icon: Leaf,
          value: `${formatNumber(objectifs.survieCible)} %`,
          label: 'taux de survie visé à 12 mois',
          tone: 'bg-lime-50 text-lime-700',
          bar: 'bg-lime-500'
        },
        {
          icon: Trash2,
          value: formatNumber(objectifs.dechets),
          label: 'tonnes de déchets à collecter',
          tone: 'bg-sky-50 text-sky-700',
          bar: 'bg-sky-500'
        },
        {
          icon: Users,
          value: formatNumber(objectifs.citoyensSensibilises),
          label: 'citoyens à sensibiliser',
          tone: 'bg-amber-50 text-amber-700',
          bar: 'bg-amber-500'
        },
        {
          icon: UserCheck,
          value: formatNumber(objectifs.participantsActifs),
          label: 'participants actifs visés',
          tone: 'bg-violet-50 text-violet-700',
          bar: 'bg-violet-500'
        }
      ]
    : [];

  return (
    <section id="objectifs" className="relative scroll-mt-24 bg-[#F5F6F1] pb-16 pt-10 sm:pb-24 sm:pt-14">
      <div className={sectionContainer}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl" data-reveal>
            <p className="section-eyebrow">
              <span className="h-px w-6 bg-naatal-green/50" aria-hidden="true" />
              Objectifs de la campagne
            </p>
            <h2 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-tight text-naatal-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
              Des cibles claires,{' '}
              <span className="font-serif font-medium italic text-naatal-green">mesurables</span> et
              partagées.
            </h2>
          </div>
          <p
            className="max-w-sm text-[15px] leading-relaxed text-slate-600 lg:pb-1"
            data-reveal
            style={{ '--reveal-delay': '120ms' }}
          >
            Les cibles du programme sont fixées par la Ville de Dakar et suivies dans la plateforme
            tout au long de la campagne.
          </p>
        </div>

        {objectifs ? (
          <dl
            className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[1.75rem] border border-emerald-950/[0.07] bg-emerald-950/[0.07] shadow-card lg:grid-cols-5"
            data-reveal
          >
            {items.map((item, index) => (
              <div
                key={item.label}
                className="group relative flex flex-col bg-white p-5 transition-colors duration-300 last:col-span-2 hover:bg-[#FBFDF9] sm:p-6 lg:p-7 lg:last:col-span-1"
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100 ${item.bar}`}
                />
                <dt className="order-2 mt-2.5 text-[13px] font-medium leading-snug text-slate-600">
                  {item.label}
                </dt>
                <dd className="order-1 flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.tone}`}
                    >
                      <item.icon size={20} strokeWidth={1.9} />
                    </span>
                    <span
                      className="font-display text-[11px] font-bold tracking-[0.18em] text-slate-300"
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <span className="mt-5 font-display text-[1.9rem] font-extrabold leading-none tracking-tight text-naatal-ink sm:text-[2.15rem] xl:text-[2.35rem]">
                    {item.value}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <div
            className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[1.75rem] border border-emerald-950/[0.07] bg-emerald-950/[0.07] shadow-card lg:grid-cols-5"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4].map((item) => (
              <div key={item} className="animate-pulse bg-white p-5 last:col-span-2 sm:p-6 lg:p-7 lg:last:col-span-1">
                <div className="h-11 w-11 rounded-2xl bg-slate-100" />
                <div className="mt-5 h-9 w-24 rounded-lg bg-slate-200" />
                <div className="mt-3 h-4 w-4/5 rounded bg-slate-100" />
                <div className="mt-2 h-4 w-3/5 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default HomeObjectives;
