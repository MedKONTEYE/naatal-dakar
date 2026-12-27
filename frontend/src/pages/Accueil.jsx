import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  Droplets,
  Gift,
  LayoutDashboard,
  Leaf,
  LogIn,
  MapPin,
  Menu,
  MessageCircle,
  QrCode,
  Scissors,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  TreePine,
  UserCheck,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProgramme } from '../context/ProgrammeContext';
import { useCampaign } from '../context/CampaignContext';
import { formatDateFr } from '../utils/campagne';
import logo from '../logo.png';

const PROGRAMME_PAR_DEFAUT = {
  nom: 'NAATAL DAKAR',
  sigle: 'DPDD',
  coordination: 'Direction de la Planification et du Développement Durable',
  initiative: 'Ville de Dakar',
  description:
    "NAATAL DAKAR est l'initiative de la Ville de Dakar pour le reverdissement, la salubrité et la mobilisation citoyenne en faveur d'un Dakar plus vert et plus propre."
};

const PILLARS = [
  {
    id: 'reverdissement',
    number: '01',
    icon: TreePine,
    title: 'Reverdissement de Dakar',
    description:
      "Planter, entretenir et suivre les arbres de la capitale pour construire une ville plus verte et plus respirable.",
    points: [
      'Suivi des plantations par site et par espèce',
      'Inventaire des arbres avec fiches accessibles par QR code',
      'Mesure du taux de survie des plants'
    ],
    iconClass: 'bg-emerald-50 text-naatal-green',
    barClass: 'bg-naatal-green'
  },
  {
    id: 'salubrite',
    number: '02',
    icon: Trash2,
    title: 'Salubrité et gestion des déchets',
    description:
      "Organiser et suivre les collectes de déchets pour améliorer le cadre de vie des quartiers de Dakar.",
    points: [
      'Suivi des collectes par zone et par période',
      'Indicateurs de tonnage collecté',
      'Rapports pour piloter les actions de propreté'
    ],
    iconClass: 'bg-sky-50 text-sky-700',
    barClass: 'bg-sky-600'
  },
  {
    id: 'mobilisation',
    number: '03',
    icon: Users,
    title: 'Mobilisation citoyenne',
    description:
      "Sensibiliser les habitants et fédérer les énergies autour des actions environnementales du programme.",
    points: [
      'Sensibilisation des citoyens, des écoles et des quartiers',
      'Équipes de bénévoles avec codes d’invitation',
      'Caravanes et actions de terrain coordonnées'
    ],
    iconClass: 'bg-amber-50 text-amber-700',
    barClass: 'bg-amber-500'
  }
];

const FEATURES = [
  {
    icon: LayoutDashboard,
    title: 'Tableau de bord et pilotage',
    description:
      'Indicateurs clés, avancement de la campagne, graphiques et rapports exportables pour suivre les résultats en temps réel.'
  },
  {
    icon: MapPin,
    title: 'Carte interactive',
    description:
      'Visualisation des interventions et des plantations sur le territoire de Dakar pour mieux cibler les actions.'
  },
  {
    icon: QrCode,
    title: 'Arbres connectés',
    description:
      'Inventaire des plantes, fiche détaillée de chaque arbre et lecture par QR code directement sur le terrain.'
  },
  {
    icon: Gift,
    title: 'Green Rewards',
    description:
      'Des points éco-citoyens récompensent les gestes utiles, avec des avantages chez les partenaires et des défis à relever.'
  },
  {
    icon: MessageCircle,
    title: 'Équipes et messagerie',
    description:
      'Coordination des équipes de bénévoles, adhésion par code d’invitation et échanges instantanés entre membres.'
  },
  {
    icon: ShieldCheck,
    title: 'Sécurité et rôles',
    description:
      'Accès protégé, permissions adaptées à chaque rôle et gestion sécurisée des comptes par les administrateurs.'
  }
];

const REWARD_ACTIONS = [
  {
    icon: Droplets,
    title: 'Arroser un arbre',
    description: 'Offrir de l’eau à un arbre planté pour favoriser sa croissance.'
  },
  {
    icon: Scissors,
    title: 'Entretenir un arbre',
    description: 'Désherber, pailler ou tailler un arbre planté.'
  },
  {
    icon: TreePine,
    title: 'Reboiser',
    description: 'Participer à une plantation ou à une transplantation.'
  },
  {
    icon: Trash2,
    title: 'Nettoyage collectif',
    description: 'Nettoyer les abords d’un arbre ou d’un site planté.'
  }
];

const STEPS = [
  {
    number: '1',
    icon: UserPlus,
    title: 'Créez votre compte',
    description:
      'Inscrivez-vous depuis la page de connexion avec vos coordonnées et un mot de passe sécurisé.'
  },
  {
    number: '2',
    icon: LogIn,
    title: 'Connectez-vous à votre espace',
    description:
      'Consultez les données du programme, la carte des interventions, les équipes et votre espace Green Rewards.'
  },
  {
    number: '3',
    icon: Sparkles,
    title: 'Contribuez à votre échelle',
    description:
      'Participez aux actions de terrain, suivez les résultats de la campagne et valorisez vos gestes pour l’environnement.'
  }
];

const CAMPAIGN_STATUS_STYLES = {
  planifiee: 'bg-amber-100 text-amber-800 border-amber-200',
  en_cours: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  terminee: 'bg-slate-100 text-slate-700 border-slate-200'
};

const formatNumber = (value) =>
  new Intl.NumberFormat('fr-FR').format(Math.max(0, Number(value) || 0));

const Accueil = () => {
  const { user, isAdmin } = useAuth();
  const { programme, objectifs, loading: programmeLoading } = useProgramme();
  const { campagne, loading: campagneLoading } = useCampaign();
  const [menuOpen, setMenuOpen] = useState(false);
  const workspacePath = isAdmin ? '/tableau-de-bord' : '/interventions';

  useEffect(() => {
    document.title = `${programme?.nom || PROGRAMME_PAR_DEFAUT.nom} - Plateforme citoyenne de gestion environnementale`;
    return () => {
      document.title = 'NAATAL DAKAR - Plateforme intelligente de gestion environnementale';
    };
  }, [programme?.nom]);

  const programmeName = programme?.nom || PROGRAMME_PAR_DEFAUT.nom;
  const coordination = programme?.coordination || PROGRAMME_PAR_DEFAUT.coordination;
  const initiative = programme?.initiative || PROGRAMME_PAR_DEFAUT.initiative;
  const description = programme?.description || PROGRAMME_PAR_DEFAUT.description;
  const organisation = programme?.sigle || PROGRAMME_PAR_DEFAUT.sigle;

  const navLinks = [
    { href: '#objectifs', label: 'Objectifs' },
    { href: '#piliers', label: 'Nos piliers' },
    { href: '#fonctionnalites', label: 'Fonctionnalités' },
    { href: '#green-rewards', label: 'Green Rewards' },
    { href: '#acces', label: 'Comment participer' }
  ];

  const objectifsList = objectifs
    ? [
        {
          icon: TreePine,
          value: formatNumber(objectifs.arbres),
          label: 'arbres à planter',
          tone: 'bg-naatal-green-light text-naatal-green-dark'
        },
        {
          icon: Leaf,
          value: `${formatNumber(objectifs.survieCible)} %`,
          label: 'taux de survie visé à 12 mois',
          tone: 'bg-lime-50 text-lime-700'
        },
        {
          icon: Trash2,
          value: formatNumber(objectifs.dechets),
          label: 'tonnes de déchets à collecter',
          tone: 'bg-sky-50 text-sky-700'
        },
        {
          icon: Users,
          value: formatNumber(objectifs.citoyensSensibilises),
          label: 'citoyens à sensibiliser',
          tone: 'bg-amber-50 text-amber-700'
        },
        {
          icon: UserCheck,
          value: formatNumber(objectifs.participantsActifs),
          label: 'participants actifs visés',
          tone: 'bg-violet-50 text-violet-700'
        }
      ]
    : [];

  const campagneStatut = campagne?.statut || 'planifiee';
  const campagneStatutLabel = campagne?.statutLabel || 'Planifiée';
  const progression = Math.min(100, Math.max(0, Number(campagne?.progression) || 0));

  const campaignSituation = (() => {
    if (!campagne) return null;
    if (campagneStatut === 'planifiee') {
      const jours = Number(campagne.joursAvantDebut) || 0;
      return jours > 0
        ? `La campagne débutera dans ${jours} jour${jours > 1 ? 's' : ''}, le ${formatDateFr(campagne.dateDebut)}.`
        : `La campagne débutera le ${formatDateFr(campagne.dateDebut)}.`;
    }
    if (campagneStatut === 'en_cours') {
      return `Jour ${campagne.jourActuel} sur ${campagne.dureeJours}.`;
    }
    return `Campagne terminée le ${formatDateFr(campagne.dateFin)}.`;
  })();

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen bg-naatal-cream text-naatal-text">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-naatal-green-dark focus:shadow-lg focus:outline-none focus:ring-4 focus:ring-naatal-green/20"
      >
        Aller au contenu
      </a>

      {/* En-tête public */}
      <header className="sticky top-0 z-40 border-b border-emerald-900/10 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link
            to="/"
            onClick={closeMenu}
            className="flex min-w-0 items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
            aria-label={`${programmeName} - Accueil`}
          >
            <span className="inline-flex shrink-0 items-center justify-center rounded-2xl bg-white p-1 shadow-sm ring-1 ring-slate-100">
              <img src={logo} alt="" className="h-10 w-auto rounded-xl object-contain" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-base font-extrabold leading-tight tracking-tight text-naatal-green-dark sm:text-lg">
                {programmeName}
              </span>
              <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 sm:text-[11px]">
                {initiative} · {organisation}
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-naatal-green-light hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <Link
                to={workspacePath}
                className="hidden items-center gap-2 rounded-xl bg-naatal-green px-3.5 py-2.5 text-sm font-semibold text-white shadow-[0_12px_28px_-14px_rgba(14,138,95,0.8)] transition-all hover:-translate-y-0.5 hover:bg-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/30 sm:inline-flex"
              >
                <LayoutDashboard size={16} />
                Mon espace
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-naatal-green/40 hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20 sm:inline-flex"
                >
                  <LogIn size={16} />
                  Se connecter
                </Link>
                <Link
                  to="/login?mode=register"
                  className="hidden items-center gap-2 rounded-xl bg-naatal-green px-3.5 py-2.5 text-sm font-semibold text-white shadow-[0_12px_28px_-14px_rgba(14,138,95,0.8)] transition-all hover:-translate-y-0.5 hover:bg-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/30 sm:inline-flex"
                >
                  <UserPlus size={16} />
                  Créer un compte
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20 lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
              aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            >
              {menuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            id="menu-mobile"
            className="border-t border-slate-200/70 bg-white px-4 pb-5 pt-3 shadow-lg sm:px-6 lg:hidden"
          >
            <nav className="flex flex-col" aria-label="Navigation mobile">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-naatal-green-light hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            {user ? (
              <Link
                to={workspacePath}
                onClick={closeMenu}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-naatal-green px-4 py-2.5 text-sm font-semibold text-white shadow-[0_12px_28px_-14px_rgba(14,138,95,0.8)] transition-colors hover:bg-naatal-green-dark"
              >
                <LayoutDashboard size={16} />
                Accéder à mon espace
              </Link>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:border-naatal-green/40 hover:text-naatal-green-dark"
                >
                  <LogIn size={16} />
                  Se connecter
                </Link>
                <Link
                  to="/login?mode=register"
                  onClick={closeMenu}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-naatal-green px-4 py-2.5 text-sm font-semibold text-white shadow-[0_12px_28px_-14px_rgba(14,138,95,0.8)] transition-colors hover:bg-naatal-green-dark"
                >
                  <UserPlus size={16} />
                  Créer un compte
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main id="contenu">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#071F19] via-[#0B3B2E] to-[#0B4234] text-white">
          <div className="pointer-events-none absolute -top-24 -right-20 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-32 -left-24 h-[28rem] w-[28rem] rounded-full bg-teal-400/10 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,0.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.6)_1px,transparent_1px)] [background-size:44px_44px]" aria-hidden="true" />

          <div className="relative mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8 lg:pb-24 lg:pt-20">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50">
                <ShieldCheck size={14} className="text-emerald-300" />
                Plateforme officielle · {initiative}
              </span>

              <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl xl:text-[3.4rem]">
                Agir ensemble pour un Dakar plus vert et plus propre.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-50/75 sm:text-lg">
                {description}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to={user ? workspacePath : '/login'}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-naatal-green-dark shadow-lg shadow-emerald-950/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/40"
                >
                  {user ? 'Accéder à mon espace' : 'Se connecter à la plateforme'}
                  <ArrowRight size={18} />
                </Link>
                <a
                  href="#piliers"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.08] px-5 py-3.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-white/[0.14] focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/40"
                >
                  Découvrir les piliers
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-emerald-50/60">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-emerald-300" />
                  Trois piliers : reverdissement, salubrité, mobilisation
                </span>
                <span className="inline-flex items-center gap-2">
                  <Store size={14} className="text-emerald-300" />
                  Green Rewards pour les citoyens
                </span>
              </div>
            </div>

            {/* Carte de campagne */}
            <div className="relative">
              <div className="absolute -inset-4 rounded-[2rem] bg-emerald-400/10 blur-2xl" aria-hidden="true" />
              <div className="relative space-y-5 rounded-3xl border border-white/10 bg-white/[0.07] p-5 shadow-elevated backdrop-blur-xl sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-100/70">
                    <CalendarDays size={15} className="text-emerald-300" />
                    Campagne
                  </span>
                  {campagne ? (
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        CAMPAIGN_STATUS_STYLES[campagneStatut] || CAMPAIGN_STATUS_STYLES.planifiee
                      }`}
                    >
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
                    <div>
                      <h2 className="font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                        {programmeName}
                      </h2>
                      <p className="mt-1 text-sm font-medium text-emerald-100/80">
                        {campagne.periode || campagne.libelle}
                      </p>
                      <p className="mt-1 text-xs text-emerald-50/55">
                        Du {formatDateFr(campagne.dateDebut)} au {formatDateFr(campagne.dateFin)}
                        {campagne.dureeJours ? ` · ${campagne.dureeJours} jours` : ''}
                      </p>
                    </div>

                    {campagneStatut === 'en_cours' && (
                      <div>
                        <div className="flex items-center justify-between text-xs text-emerald-50/70">
                          <span>{campaignSituation}</span>
                          <span className="font-semibold text-emerald-200">{progression} %</span>
                        </div>
                        <div
                          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={progression}
                          aria-label="Avancement de la campagne"
                        >
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                            style={{ width: `${progression}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {campagneStatut !== 'en_cours' && campaignSituation && (
                      <p className="rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-3 text-sm text-emerald-50/80">
                        {campaignSituation}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-3 text-sm text-emerald-50/70">
                    {campagneLoading
                      ? 'Chargement du calendrier de la campagne…'
                      : 'Le calendrier de la campagne sera communiqué prochainement.'}
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
                  {PILLARS.map((pillar) => (
                    <div
                      key={pillar.id}
                      className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-2 py-3 text-center"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-300/15 text-emerald-200">
                        <pillar.icon size={17} />
                      </span>
                      <span className="text-[11px] font-semibold leading-tight text-emerald-50/75">
                        {pillar.title.split(' ')[0]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Objectifs */}
        {(objectifs || programmeLoading) && (
          <section id="objectifs" className="scroll-mt-24 py-16 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl">
                <p className="section-eyebrow">Objectifs de la campagne</p>
                <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                  Des objectifs clairs, mesurables et partagés.
                </h2>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  Les cibles du programme sont fixées par la Ville de Dakar et suivies dans la plateforme
                  tout au long de la campagne.
                </p>
              </div>

              {objectifs ? (
                <dl className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  {objectifsList.map((item) => (
                    <div key={item.label} className="surface-card flex flex-col p-5">
                      <dt className="order-2 mt-4 block text-sm font-medium leading-snug text-slate-600">
                        {item.label}
                      </dt>
                      <dd className="order-1 flex items-center justify-between gap-3">
                        <span className="font-display text-3xl font-extrabold tracking-tight text-slate-900">
                          {item.value}
                        </span>
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${item.tone}`}>
                          <item.icon size={20} />
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((item) => (
                    <div key={item} className="surface-card animate-pulse p-5">
                      <div className="h-9 w-20 rounded-lg bg-slate-200" />
                      <div className="mt-4 h-4 w-4/5 rounded bg-slate-100" />
                      <div className="mt-2 h-4 w-3/5 rounded bg-slate-100" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Les trois piliers */}
        <section id="piliers" className="scroll-mt-24 border-y border-slate-200/70 bg-white/60 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="section-eyebrow">Trois piliers, une même ambition</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Une action coordonnée pour transformer Dakar.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                {programmeName} réunit les acteurs et les données nécessaires pour agir sur
                l’environnement urbain, quartier par quartier.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
              {PILLARS.map((pillar) => (
                <article key={pillar.id} className="premium-card flex flex-col overflow-hidden p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${pillar.iconClass}`}>
                      <pillar.icon size={22} />
                    </span>
                    <span className="font-display text-sm font-bold text-slate-300">{pillar.number}</span>
                  </div>

                  <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-slate-900">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{pillar.description}</p>

                  <ul className="mt-5 space-y-2.5">
                    {pillar.points.map((point) => (
                      <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-naatal-green" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  <div className={`mt-6 h-1 w-full rounded-full ${pillar.barClass}`} aria-hidden="true" />
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Fonctionnalités */}
        <section id="fonctionnalites" className="scroll-mt-24 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="section-eyebrow">La plateforme</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Tous les outils du programme réunis en un seul espace.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                De la saisie des interventions sur le terrain jusqu’aux rapports de pilotage,
                la plateforme centralise les données du programme et les met à la disposition des équipes.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <article key={feature.title} className="surface-card p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-naatal-green-light text-naatal-green-dark">
                    <feature.icon size={20} />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Green Rewards */}
        <section id="green-rewards" className="scroll-mt-24 pb-16 sm:pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B3B2E] via-[#0B3A2D] to-[#071F19] px-5 py-10 text-white shadow-elevated sm:px-10 sm:py-12 lg:px-14">
              <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl" aria-hidden="true" />

              <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50">
                    <Gift size={14} className="text-emerald-300" />
                    Green Rewards
                  </span>
                  <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                    Agir pour l’environnement a une valeur.
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-emerald-50/75 sm:text-base">
                    Chaque geste en faveur des arbres et de la propreté de Dakar rapporte des points
                    éco-citoyens, utilisables chez les commerçants partenaires pour bénéficier de réductions.
                    Relevez aussi des défis, gagnez des badges et suivez votre progression.
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-emerald-50/80">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-300" />
                      Points crédités après validation de l’intervention
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-300" />
                      Réductions en FCFA chez les partenaires locaux
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-300" />
                      Défis écologiques, badges et classement des citoyens
                    </li>
                  </ul>
                  <Link
                    to={user ? '/green-rewards' : '/login'}
                    className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-naatal-green-dark shadow-lg shadow-emerald-950/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/40"
                  >
                    Accéder à mes Green Rewards
                    <ArrowRight size={17} />
                  </Link>
                </div>

                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {REWARD_ACTIONS.map((action) => (
                    <li
                      key={action.title}
                      className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-300/15 text-emerald-200">
                        <action.icon size={18} />
                      </span>
                      <h3 className="mt-3 font-display text-base font-bold text-white">{action.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-50/65">{action.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Comment participer */}
        <section id="acces" className="scroll-mt-24 border-t border-slate-200/70 bg-white/60 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="section-eyebrow">Passer à l’action</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Rejoindre {programmeName} en trois étapes.
              </h2>
            </div>

            <ol className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
              {STEPS.map((step) => (
                <li key={step.number} className="surface-card p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-naatal-green-light text-naatal-green-dark">
                      <step.icon size={20} />
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-naatal-green-dark font-display text-sm font-bold text-white">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
                </li>
              ))}
            </ol>

            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-900">
              <Award size={19} className="mt-0.5 shrink-0 text-amber-600" />
              <p>
                <span className="font-semibold">Bon à savoir :</span> un compte créé en ligne dispose
                d’un accès en lecture seule. Un administrateur peut ensuite vous attribuer des droits
                de saisie ou de gestion selon votre rôle dans le programme.
              </p>
            </div>

            {/* Appel à l'action final */}
            <div className="mt-12 overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-naatal-green to-naatal-green-dark px-6 py-9 text-white shadow-card sm:px-10 sm:py-10">
              <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Prêt à agir pour un Dakar plus vert et plus propre ?
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-emerald-50/80 sm:text-base">
                    {user
                      ? 'Retrouvez votre tableau de bord, vos interventions et votre espace personnel pour suivre la campagne et valoriser vos actions.'
                      : 'Connectez-vous à votre espace ou créez votre compte citoyen pour suivre la campagne et valoriser vos actions.'}
                  </p>
                </div>
                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                  {user ? (
                    <Link
                      to={workspacePath}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-naatal-green-dark shadow-lg shadow-emerald-950/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/40"
                    >
                      <LayoutDashboard size={17} />
                      Accéder à mon espace
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/login?mode=register"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-naatal-green-dark shadow-lg shadow-emerald-950/25 transition-all hover:-translate-y-0.5 hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/40"
                      >
                        <UserPlus size={17} />
                        Créer un compte
                      </Link>
                      <Link
                        to="/login"
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-white/[0.18] focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/40"
                      >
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
      </main>

      {/* Pied de page */}
      <footer className="border-t border-emerald-900/10 bg-white/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-8">
          <div className="max-w-md">
            <div className="flex items-center gap-3">
              <span className="inline-flex shrink-0 items-center justify-center rounded-2xl bg-white p-1 shadow-sm ring-1 ring-slate-100">
                <img src={logo} alt="" className="h-10 w-auto rounded-xl object-contain" />
              </span>
              <div>
                <p className="font-display text-lg font-extrabold leading-tight tracking-tight text-naatal-green-dark">
                  {programmeName}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-naatal-green">
                  {initiative} · {organisation}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Plateforme citoyenne de gestion environnementale : reverdissement, salubrité
              et mobilisation citoyenne.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">{coordination}</p>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Explorer</p>
              <ul className="mt-3 space-y-2">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="rounded text-sm text-slate-600 transition-colors hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Accès</p>
              <ul className="mt-3 space-y-2">
                {user ? (
                  <>
                    <li>
                      <Link
                        to={workspacePath}
                        className="rounded text-sm text-slate-600 transition-colors hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
                      >
                        Mon espace
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/compte"
                        className="rounded text-sm text-slate-600 transition-colors hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
                      >
                        Mon compte
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link
                        to="/login"
                        className="rounded text-sm text-slate-600 transition-colors hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
                      >
                        Se connecter
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/login?mode=register"
                        className="rounded text-sm text-slate-600 transition-colors hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
                      >
                        Créer un compte
                      </Link>
                    </li>
                  </>
                )}
                <li className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                  <ShieldCheck size={15} className="text-naatal-green" />
                  Accès sécurisé
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200/70">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <span>© {new Date().getFullYear()} {initiative} · {programmeName}</span>
            <span>{coordination}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Accueil;
