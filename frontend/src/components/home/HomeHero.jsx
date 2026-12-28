import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  LayoutDashboard,
  UserPlus
} from 'lucide-react';
import { formatDateFr, formatDateShortFr } from '../../utils/campagne';
import { btnPrimary, btnOutline } from './homeStyles';
import HomeDakarMap from './HomeDakarMap';

const CAMPAIGN_STATUS_STYLES = {
  planifiee: 'border-amber-300/25 bg-amber-300/10 text-amber-200',
  en_cours: 'border-emerald-300/25 bg-emerald-300/10 text-emerald-200',
  terminee: 'border-white/15 bg-white/10 text-white/75'
};

const CAMPAIGN_STATUS_DOTS = {
  planifiee: 'bg-amber-300',
  en_cours: 'bg-emerald-300',
  terminee: 'bg-white/60'
};

const HomeHero = ({
  user,
  workspacePath,
  programmeName,
  initiative,
  description,
  campagne,
  campagneLoading
}) => {
  const campagneStatut = campagne?.statut || 'planifiee';
  const campagneStatutLabel = campagne?.statutLabel || 'Planifiée';
  const progression = Math.min(100, Math.max(0, Number(campagne?.progression) || 0));

  const dateRange =
    campagne?.dateDebut && campagne?.dateFin
      ? `Du ${formatDateShortFr(campagne.dateDebut)} au ${formatDateShortFr(campagne.dateFin)}${
          campagne.dureeJours ? ` · ${campagne.dureeJours} jours` : ''
        }`
      : '';

  const situation = (() => {
    if (!campagne) return '';
    if (campagneStatut === 'planifiee') {
      const jours = Number(campagne.joursAvantDebut) || 0;
      if (campagne.dateDebut && jours > 0) {
        return `La campagne débutera dans ${jours} jour${jours > 1 ? 's' : ''}, le ${formatDateFr(
          campagne.dateDebut
        )}.`;
      }
      if (campagne.dateDebut) {
        return `La campagne débutera le ${formatDateFr(campagne.dateDebut)}.`;
      }
      return 'Le calendrier de la campagne sera communiqué prochainement.';
    }
    if (campagneStatut === 'en_cours') {
      return campagne.jourActuel && campagne.dureeJours
        ? `Jour ${campagne.jourActuel} sur ${campagne.dureeJours}`
        : 'Campagne en cours';
    }
    return campagne.dateFin
      ? `Campagne terminée le ${formatDateFr(campagne.dateFin)}.`
      : 'Campagne terminée.';
  })();

  return (
    <section className="home-hero relative isolate bg-[#F5F6F1]">
      {/* Ambiance : halos, grille et dégradés */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-40 -top-48 h-[40rem] w-[40rem] rounded-full bg-[radial-gradient(circle,rgba(14,138,95,0.20),transparent_62%)]" />
        <div className="absolute -left-40 top-1/3 h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(circle,rgba(201,154,75,0.16),transparent_62%)]" />
        <div className="home-grid-pattern home-grid-fade absolute inset-0 opacity-70" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#F5F6F1]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 sm:pb-24 sm:pt-16 lg:px-8 lg:pb-28 lg:pt-20">
        <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 xl:gap-14">
          {/* Colonne éditoriale */}
          <div className="min-w-0 max-w-2xl">
            <span className="inline-flex animate-fade-up items-center gap-2.5 rounded-full border border-emerald-950/10 bg-white/80 py-1.5 pl-2 pr-4 text-[11px] font-bold uppercase tracking-[0.16em] text-naatal-green-dark shadow-soft backdrop-blur">
              <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-naatal-green-light">
                <span className="absolute inline-flex h-2.5 w-2.5 animate-ping rounded-full bg-naatal-green opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-naatal-green" />
              </span>
              Initiative officielle · {initiative}
            </span>

            <h1
              className="mt-6 animate-fade-up text-balance font-display text-[2.5rem] font-extrabold leading-[1.04] tracking-[-0.035em] text-naatal-ink sm:text-[3.3rem] lg:text-[3.6rem] xl:text-[4rem]"
              style={{ animationDelay: '80ms' }}
            >
              Ensemble, faisons de Dakar une ville plus{' '}
              <span className="relative inline-block whitespace-nowrap font-serif font-medium italic tracking-[-0.01em] text-naatal-green">
                verte
                <svg
                  viewBox="0 0 160 10"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="absolute -bottom-1 left-0 h-2 w-full text-emerald-500/60 sm:-bottom-1.5 sm:h-2.5"
                >
                  <path
                    d="M3 6 C 30 1, 58 9, 88 4 S 138 2, 157 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{' '}
              et plus{' '}
              <span className="font-serif font-medium italic tracking-[-0.01em] text-naatal-green">
                propre.
              </span>
            </h1>

            <p
              className="mt-7 max-w-xl animate-fade-up text-[16px] leading-[1.8] text-slate-600 sm:text-[17px]"
              style={{ animationDelay: '160ms' }}
            >
              {description}
            </p>

            <div
              className="mt-8 flex animate-fade-up flex-col gap-3 sm:flex-row sm:items-center"
              style={{ animationDelay: '240ms' }}
            >
              {user ? (
                <Link to={workspacePath} className={btnPrimary}>
                  <LayoutDashboard size={18} />
                  Accéder à mon espace
                  <ArrowRight size={17} />
                </Link>
              ) : (
                <Link to="/login?mode=register" className={btnPrimary}>
                  <UserPlus size={18} />
                  Créer mon compte
                  <ArrowRight size={17} />
                </Link>
              )}
              <a href="#piliers" className={btnOutline}>
                Découvrir le programme
                <ArrowDown size={16} />
              </a>
            </div>

            {!user && (
              <p
                className="mt-4 animate-fade-up text-sm text-slate-500"
                style={{ animationDelay: '280ms' }}
              >
                Déjà inscrit ?{' '}
                <Link
                  to="/login"
                  className="rounded font-semibold text-naatal-green-dark underline decoration-naatal-green/40 underline-offset-4 transition-colors hover:decoration-naatal-green focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
                >
                  Se connecter
                </Link>
              </p>
            )}

            <ul
              className="mt-9 flex max-w-xl animate-fade-up flex-wrap gap-x-6 gap-y-3 border-t border-emerald-950/[0.08] pt-6 text-[13px] font-medium text-slate-600"
              style={{ animationDelay: '320ms' }}
            >
              <li className="inline-flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-naatal-green" />
                Trois piliers complémentaires
              </li>
              <li className="inline-flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-naatal-green" />
                Arbres connectés par QR code
              </li>
              <li className="inline-flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-naatal-green" />
                Points éco-citoyens Green Rewards
              </li>
            </ul>
          </div>

          {/* Composition visuelle : carte interactive et campagne */}
          <div
            className="relative mx-auto min-w-0 w-full max-w-[560px] animate-fade-up lg:max-w-none"
            style={{ animationDelay: '200ms' }}
          >
            <div
              aria-hidden="true"
              className="absolute -inset-4 -z-10 rounded-full bg-[radial-gradient(circle_at_center,rgba(14,138,95,0.18),transparent_65%)] blur-2xl sm:-inset-8"
            />

            <div className="relative rounded-[2rem] border border-white bg-white p-2.5 shadow-elevated sm:p-3">
              <HomeDakarMap user={user} />

              {/* Carte de campagne */}
              <div className="relative mt-2.5 overflow-hidden rounded-[1.45rem] bg-naatal-green-dark p-4 text-white sm:p-5">
                <div
                  aria-hidden="true"
                  className="home-dots-dark pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-60"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-14 -top-20 h-44 w-44 rounded-full bg-emerald-400/20 blur-2xl"
                />

                <div className="relative">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.18em] text-emerald-100/70">
                      <CalendarDays size={13} className="text-emerald-300" />
                      Campagne
                    </span>
                    {campagne ? (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${
                          CAMPAIGN_STATUS_STYLES[campagneStatut] || CAMPAIGN_STATUS_STYLES.planifiee
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            CAMPAIGN_STATUS_DOTS[campagneStatut] || CAMPAIGN_STATUS_DOTS.planifiee
                          }`}
                        />
                        {campagneStatutLabel}
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-emerald-100/55">
                        {campagneLoading ? 'Chargement…' : 'Non configurée'}
                      </span>
                    )}
                  </div>

                  {campagne ? (
                    <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
                      <div className="min-w-0">
                        <p className="font-display text-base font-bold leading-snug text-white">
                          {campagne.periode || campagne.libelle || programmeName}
                        </p>
                        {dateRange && (
                          <p className="mt-1 text-[11.5px] leading-relaxed text-emerald-50/65">
                            {dateRange}
                          </p>
                        )}
                      </div>

                      {campagneStatut === 'en_cours' ? (
                        <div className="sm:w-[44%] sm:shrink-0">
                          <div className="flex items-center justify-between gap-2 text-[11.5px] text-emerald-50/75">
                            <span>{situation}</span>
                            <span className="font-bold text-emerald-200">{progression} %</span>
                          </div>
                          <div
                            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={progression}
                            aria-label="Avancement de la campagne"
                          >
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-300"
                              style={{ width: `${progression}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="border-t border-white/10 pt-2.5 text-[11.5px] leading-relaxed text-emerald-50/75 sm:max-w-[46%] sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0 sm:text-right">
                          {situation}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-3 text-[12px] leading-relaxed text-emerald-50/70">
                      {campagneLoading
                        ? 'Chargement du calendrier de la campagne…'
                        : 'Le calendrier de la campagne sera communiqué prochainement.'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomeHero;
