import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  LayoutDashboard,
  LogIn,
  Sparkles,
  UserPlus
} from 'lucide-react';
import { PARTICIPATION_STEPS } from './homeData';
import { btnGhostDark, btnWhite, sectionContainer } from './homeStyles';

const HomeParticipate = ({ user, workspacePath, programmeName }) => (
  <section
    id="acces"
    className="relative scroll-mt-24 overflow-hidden border-t border-emerald-950/[0.06] bg-white py-20 sm:py-28"
  >
    <div className={sectionContainer}>
      <div className="mx-auto max-w-3xl text-center" data-reveal>
        <p className="section-eyebrow justify-center">
          <span className="h-px w-6 bg-naatal-green/50" aria-hidden="true" />
          Passer à l’action
          <span className="h-px w-6 bg-naatal-green/50" aria-hidden="true" />
        </p>
        <h2 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-tight text-naatal-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
          Rejoindre {programmeName} en{' '}
          <span className="font-serif font-medium italic text-naatal-green">trois étapes.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-[15.5px] leading-relaxed text-slate-600">
          Un parcours simple, pensé pour les citoyens comme pour les équipes de terrain.
        </p>
      </div>

      <ol className="relative mt-16 grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-8">
        {PARTICIPATION_STEPS.map((step, index) => (
          <li
            key={step.number}
            data-reveal
            style={{ '--reveal-delay': `${index * 110}ms` }}
            className="relative flex flex-col"
          >
            {index < PARTICIPATION_STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-14 right-[-60px] top-7 hidden border-t-2 border-dashed border-emerald-900/15 lg:block"
              />
            )}
            <div className="flex items-center gap-4">
              <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-naatal-green-dark text-white shadow-[0_16px_30px_-14px_rgba(11,59,46,0.8)] ring-8 ring-white transition-transform duration-300 hover:-translate-y-1">
                <step.icon size={22} strokeWidth={1.9} />
              </span>
              <span className="relative z-10 bg-white px-1.5 font-display text-[11px] font-bold uppercase tracking-[0.2em] text-naatal-green">
                {step.label}
              </span>
            </div>

            <div className="mt-6 flex flex-1 flex-col rounded-[1.6rem] border border-emerald-950/[0.07] bg-[#FAFBF8] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-naatal-green/20 hover:bg-white hover:shadow-card sm:p-7">
              <h3 className="font-display text-xl font-bold tracking-tight text-naatal-ink">
                {step.title}
              </h3>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-slate-600">
                {step.description}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div
        data-reveal
        className="mt-12 flex flex-col gap-4 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-5 sm:flex-row sm:items-start sm:p-6"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <Award size={19} />
        </span>
        <div>
          <p className="font-display text-sm font-bold text-amber-950">Bon à savoir</p>
          <p className="mt-1 text-sm leading-relaxed text-amber-900/80">
            Un compte créé en ligne dispose d’un accès en lecture seule. Un administrateur peut
            ensuite vous attribuer des droits de saisie ou de gestion selon votre rôle dans le
            programme.
          </p>
        </div>
      </div>

      {/* Appel à l'action final */}
      <div
        data-reveal
        className="relative mt-14 overflow-hidden rounded-[2rem] bg-gradient-to-br from-naatal-green via-[#0C7A54] to-naatal-green-dark px-6 py-10 text-white shadow-elevated sm:rounded-[2.5rem] sm:px-10 sm:py-12 lg:px-14 lg:py-14"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="home-dots-dark home-dots-fade absolute inset-0 opacity-30" />
          <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-10 -top-14 h-56 w-56 rounded-full border border-white/10" />
          <div className="absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-lime-300/15 blur-3xl" />
        </div>

        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-50">
              <Sparkles size={13} className="text-lime-200" />
              {user ? 'Votre espace vous attend' : 'Rejoignez le mouvement'}
            </span>
            <h2 className="mt-5 text-balance font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl">
              Prêt à agir pour un Dakar plus{' '}
              <span className="font-serif font-medium italic text-lime-200">vert</span> et plus
              propre ?
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-emerald-50/80 sm:text-[15.5px]">
              {user
                ? 'Retrouvez votre tableau de bord, vos interventions et votre espace personnel pour suivre la campagne et valoriser vos actions.'
                : 'Créez votre compte citoyen pour suivre la campagne, consulter la carte des interventions et valoriser vos gestes pour l’environnement.'}
            </p>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col xl:flex-row">
            {user ? (
              <>
                <Link to={workspacePath} className={btnWhite}>
                  <LayoutDashboard size={17} />
                  Accéder à mon espace
                  <ArrowRight size={16} />
                </Link>
                <Link to="/compte" className={btnGhostDark}>
                  Mon compte
                </Link>
              </>
            ) : (
              <>
                <Link to="/login?mode=register" className={btnWhite}>
                  <UserPlus size={17} />
                  Créer mon compte
                  <ArrowRight size={16} />
                </Link>
                <Link to="/login" className={btnGhostDark}>
                  <LogIn size={17} />
                  Se connecter
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  </section>
);

export default HomeParticipate;
