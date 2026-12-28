import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Gift } from 'lucide-react';
import { REWARD_ACTIONS, REWARD_BENEFITS } from './homeData';
import { btnWhite, sectionContainer } from './homeStyles';

const HomeRewards = ({ user }) => (
  <section id="green-rewards" className="relative scroll-mt-24 bg-[#F5F6F1] py-16 sm:py-24">
    <div className={sectionContainer}>
      <div
        data-reveal
        className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0B3B2E] via-[#0A3428] to-[#051C16] px-5 py-10 text-white shadow-elevated sm:rounded-[2.75rem] sm:px-10 sm:py-14 lg:px-16 lg:py-16"
      >
        {/* Décor : anneaux concentriques et halos */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-28 h-[26rem] w-[26rem] rounded-full border border-white/[0.07]" />
          <div className="absolute -right-10 -top-14 h-[20rem] w-[20rem] rounded-full border border-white/[0.06]" />
          <div className="absolute right-8 top-6 h-56 w-56 rounded-full border border-white/[0.05]" />
          <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="absolute right-1/3 top-0 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />
        </div>

        <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-14">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/25 bg-amber-300/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-100">
              <Gift size={14} className="text-amber-300" />
              Green Rewards
            </span>

            <h2 className="mt-6 text-balance font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl lg:text-[2.65rem]">
              Agir pour l’environnement a une{' '}
              <span className="font-serif font-medium italic text-amber-200/95">vraie valeur.</span>
            </h2>

            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-emerald-50/70 sm:text-base">
              Chaque geste en faveur des arbres et de la propreté de Dakar rapporte des points
              éco-citoyens, utilisables chez les commerçants partenaires pour bénéficier de
              réductions. Relevez aussi des défis, gagnez des badges et suivez votre progression.
            </p>

            <ul className="mt-7 space-y-3 text-sm text-emerald-50/80">
              <li className="flex items-start gap-3">
                <CheckCircle2 size={18} className="mt-px shrink-0 text-amber-300" aria-hidden="true" />
                Points crédités après validation de l’intervention
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 size={18} className="mt-px shrink-0 text-amber-300" aria-hidden="true" />
                Réductions en FCFA chez les partenaires locaux
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 size={18} className="mt-px shrink-0 text-amber-300" aria-hidden="true" />
                Défis écologiques, badges et classement des citoyens
              </li>
            </ul>

            <Link to={user ? '/green-rewards' : '/login'} className={`${btnWhite} mt-8`}>
              Accéder à mes Green Rewards
              <ArrowRight size={17} />
            </Link>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-100/60">
                Des gestes qui comptent
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-emerald-50/70">
                <CheckCircle2 size={13} className="text-emerald-300" aria-hidden="true" />
                Validés sur le terrain
              </span>
            </div>

            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {REWARD_ACTIONS.map((action) => (
                <li
                  key={action.title}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.055] p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-amber-200/25 hover:bg-white/[0.09]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-300/10 text-emerald-200 ring-1 ring-inset ring-emerald-200/15 transition-colors duration-300 group-hover:bg-amber-300/10 group-hover:text-amber-200">
                      <action.icon size={20} strokeWidth={1.9} />
                    </span>
                    <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-100/55">
                      + Points
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-white">
                    {action.title}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-emerald-50/60">
                    {action.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="relative mt-10 grid grid-cols-1 gap-5 border-t border-white/10 pt-8 sm:grid-cols-3 lg:mt-12">
          {REWARD_BENEFITS.map((benefit) => (
            <div key={benefit.title} className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-amber-200 ring-1 ring-inset ring-white/10">
                <benefit.icon size={18} strokeWidth={1.9} />
              </span>
              <div>
                <p className="font-display text-sm font-bold text-white">{benefit.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-emerald-50/55">
                  {benefit.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

export default HomeRewards;
