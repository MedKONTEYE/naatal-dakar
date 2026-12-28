import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Gift,
  LayoutDashboard,
  MapPin,
  UserPlus
} from 'lucide-react';
import { formatDateFr } from '../../utils/campagne';
import { btnPrimary, btnOutline } from './homeStyles';

const LAND_PATH =
  'M 600 0 L 600 470 L 470 470 C 440 452 415 430 405 400 C 395 372 365 356 330 352 C 300 348 275 362 250 352 C 215 340 190 322 160 316 C 130 310 108 292 96 268 C 84 244 80 214 86 188 C 92 160 106 138 128 122 C 152 104 184 110 208 108 C 236 106 262 92 294 82 C 328 70 352 46 392 38 C 430 30 466 34 500 22 C 535 10 566 6 600 0 Z';

const MAP_ROADS = [
  'M 96 196 C 170 176 240 172 318 152 C 392 132 470 112 592 84',
  'M 138 278 C 216 254 296 252 372 276 C 434 296 494 328 560 412',
  'M 322 142 C 318 206 346 270 406 322 C 438 352 462 402 486 462',
  'M 252 158 C 236 202 244 268 204 312',
  'M 418 70 C 430 122 438 182 462 246 C 478 288 500 330 528 372'
];

const MAP_PINS = [
  { label: 'Yoff', x: 196, y: 122, color: '#0E8A5F', labelY: 104 },
  { label: 'Almadies', x: 116, y: 172, color: '#0E8A5F', labelY: 194 },
  { label: 'Ouakam', x: 170, y: 222, color: '#0E8A5F', labelY: 244 },
  { label: 'Plateau', x: 250, y: 244, color: '#0E8A5F', labelY: 222 },
  { label: 'Hann', x: 372, y: 286, color: '#0284C7', labelY: 308 },
  { label: 'Guédiawaye', x: 436, y: 104, color: '#D97706', labelY: 86 },
  { label: 'Pikine', x: 486, y: 188, color: '#0284C7', labelY: 170 },
  { label: 'Rufisque', x: 548, y: 278, color: '#0E8A5F', labelY: 260 }
];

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

const DakarMapIllustration = () => (
  <svg
    viewBox="0 0 600 470"
    role="img"
    aria-label="Illustration de la carte des interventions à Dakar"
    className="block h-auto w-full select-none"
    preserveAspectRatio="xMidYMid slice"
  >
    <defs>
      <linearGradient id="home-map-ocean" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#DDF1EA" />
        <stop offset="55%" stopColor="#CBE8DE" />
        <stop offset="100%" stopColor="#B9DDD0" />
      </linearGradient>
      <linearGradient id="home-map-land" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#F8FBF2" />
        <stop offset="55%" stopColor="#EAF3DF" />
        <stop offset="100%" stopColor="#DCEBCF" />
      </linearGradient>
      <radialGradient id="home-map-glow" cx="50%" cy="45%" r="60%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </radialGradient>
    </defs>

    <rect width="600" height="470" fill="url(#home-map-ocean)" />
    <circle cx="230" cy="200" r="230" fill="url(#home-map-glow)" />

    {/* Contour lines in the ocean */}
    <g fill="none" stroke="#FFFFFF" strokeLinecap="round">
      <path d="M 26 104 C 64 78 108 86 146 58" strokeOpacity="0.5" strokeWidth="1.4" />
      <path d="M 14 132 C 62 102 112 112 160 78" strokeOpacity="0.32" strokeWidth="1.2" />
      <path d="M 20 320 C 58 342 100 352 138 386" strokeOpacity="0.45" strokeWidth="1.4" />
      <path d="M 44 406 C 104 420 164 440 228 468" strokeOpacity="0.36" strokeWidth="1.2" />
      <path d="M 6 372 C 50 392 92 406 126 438" strokeOpacity="0.3" strokeWidth="1.2" />
    </g>

    {/* Île de Gorée */}
    <ellipse
      cx="314"
      cy="398"
      rx="17"
      ry="7"
      transform="rotate(-18 314 398)"
      fill="#E7F1DA"
      stroke="#FFFFFF"
      strokeWidth="3"
    />

    {/* Presqu'île du Cap-Vert */}
    <path d={LAND_PATH} fill="url(#home-map-land)" />
    <path
      d={LAND_PATH}
      fill="none"
      stroke="#FFFFFF"
      strokeOpacity="0.85"
      strokeWidth="5"
      strokeLinejoin="round"
    />

    {/* Espaces verts */}
    <g fill="#B7DD8A">
      <ellipse cx="250" cy="196" rx="34" ry="17" transform="rotate(-12 250 196)" opacity="0.5" />
      <ellipse cx="452" cy="142" rx="44" ry="20" transform="rotate(-8 452 142)" opacity="0.42" />
      <ellipse cx="524" cy="346" rx="28" ry="14" transform="rotate(15 524 346)" opacity="0.45" />
    </g>

    {/* Voirie */}
    <g fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="3" strokeLinecap="round">
      {MAP_ROADS.map((road) => (
        <path key={road} d={road} />
      ))}
    </g>

    {/* Itinéraire des interventions */}
    <path
      d="M 116 172 C 140 200 150 214 170 222 C 196 236 222 248 250 248 C 300 262 336 286 372 286 C 420 286 444 236 486 188 C 510 214 526 250 548 278"
      fill="none"
      stroke="#0E8A5F"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeDasharray="1 10"
      opacity="0.75"
    />

    {/* Points d'intervention */}
    {MAP_PINS.map((pin, index) => (
      <g key={pin.label}>
        <circle
          cx={pin.x}
          cy={pin.y}
          r="11"
          fill={pin.color}
          opacity="0.22"
          className="home-map-ping"
          style={{ animationDelay: `${(index % 4) * 0.45}s` }}
        />
        <circle cx={pin.x} cy={pin.y} r="8" fill="#FFFFFF" />
        <circle cx={pin.x} cy={pin.y} r="4.6" fill={pin.color} />
        <text
          x={pin.x}
          y={pin.labelY}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="#173A2F"
          stroke="#F4F9EE"
          strokeWidth="3.5"
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          {pin.label}
        </text>
      </g>
    ))}
  </svg>
);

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
      ? `Du ${formatDateFr(campagne.dateDebut)} au ${formatDateFr(campagne.dateFin)}${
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
    <section className="relative isolate overflow-hidden bg-[#F5F6F1]">
      {/* Ambiance : halos, grille et dégradés */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-40 -top-48 h-[40rem] w-[40rem] rounded-full bg-[radial-gradient(circle,rgba(14,138,95,0.20),transparent_62%)]" />
        <div className="absolute -left-40 top-1/3 h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(circle,rgba(201,154,75,0.16),transparent_62%)]" />
        <div className="home-grid-pattern home-grid-fade absolute inset-0 opacity-70" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#F5F6F1]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 sm:pb-24 sm:pt-16 lg:px-8 lg:pb-28 lg:pt-20">
        <div className="grid items-center gap-16 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 xl:gap-14">
          {/* Colonne éditoriale */}
          <div className="max-w-2xl">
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

          {/* Composition visuelle : carte, campagne et récompenses */}
          <div
            className="relative mx-auto w-full max-w-[560px] animate-fade-up pb-16 lg:max-w-none lg:pb-0"
            style={{ animationDelay: '200ms' }}
          >
            <div
              aria-hidden="true"
              className="absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(circle_at_center,rgba(14,138,95,0.18),transparent_65%)] blur-2xl"
            />

            <div className="relative rounded-[2rem] border border-white bg-white p-2.5 shadow-elevated sm:p-3">
              <div className="relative overflow-hidden rounded-[1.55rem] bg-gradient-to-br from-[#DCEFE7] via-[#CFE8DE] to-[#BFE0D3]">
                <DakarMapIllustration />

                <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/85 px-3 py-1.5 text-[11px] font-bold text-naatal-green-dark shadow-soft backdrop-blur">
                  <MapPin size={13} className="text-naatal-green" />
                  Carte des interventions
                </div>

                <div className="absolute bottom-4 right-4 hidden flex-col gap-1.5 rounded-2xl border border-white/70 bg-white/85 p-3 text-[11px] font-semibold text-slate-700 shadow-soft backdrop-blur sm:flex">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Reverdissement
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-sky-500" />
                    Salubrité
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Mobilisation
                  </span>
                </div>
              </div>
            </div>

            {/* Pastille Green Rewards */}
            <div className="absolute -top-10 right-2 z-10 flex animate-fade-up items-center gap-2.5 rounded-2xl border border-white bg-white/95 px-3 py-2.5 shadow-card backdrop-blur sm:-top-5 sm:right-6 lg:-right-4" style={{ animationDelay: '480ms' }}>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <Gift size={17} />
              </span>
              <span>
                <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Green Rewards
                </span>
                <span className="block font-display text-[13px] font-bold leading-tight text-naatal-ink">
                  Arrosage validé
                </span>
                <span className="block text-[11px] font-semibold text-naatal-green">
                  + points éco-citoyens
                </span>
              </span>
            </div>

            {/* Carte de campagne */}
            <div className="absolute -bottom-4 left-1/2 z-10 w-[min(21rem,92%)] -translate-x-1/2 rounded-[1.35rem] border border-white/10 bg-naatal-green-dark p-4 text-white shadow-elevated sm:left-3 sm:translate-x-0 lg:-left-8 lg:bottom-8">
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
                <>
                  <p className="mt-3 font-display text-base font-bold leading-snug text-white">
                    {campagne.periode || campagne.libelle || programmeName}
                  </p>
                  {dateRange && (
                    <p className="mt-1 text-[11.5px] text-emerald-50/65">{dateRange}</p>
                  )}

                  {campagneStatut === 'en_cours' ? (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11.5px] text-emerald-50/75">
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
                    <p className="mt-3 border-t border-white/10 pt-2.5 text-[11.5px] leading-relaxed text-emerald-50/75">
                      {situation}
                    </p>
                  )}
                </>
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
    </section>
  );
};

export default HomeHero;
