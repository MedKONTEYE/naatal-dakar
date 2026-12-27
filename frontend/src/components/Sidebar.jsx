import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  MapPin,
  ClipboardList,
  TreePine,
  Trash2,
  Users,
  UserCog,
  FileText,
  Settings,
  ShieldCheck,
  Plus,
  QrCode,
  Lock,
  User,
  MessageCircle,
  Gift,
  X,
  Leaf,
  CalendarDays
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useCampaign } from '../context/CampaignContext';
import { useProgramme } from '../context/ProgrammeContext';
import { useMessaging } from '../context/MessagingContext';
import { formatDateShortFr } from '../utils/campagne';

const Sidebar = ({ isOpen, onClose }) => {
  const { can, user, isAdmin } = useAuth();
  const { campagne } = useCampaign();
  const { programme } = useProgramme();
  const { unreadTotal } = useMessaging();
  const canWrite = can('operations.write');
  const organisation = programme?.sigle || 'DPDD';

  const sections = [
    {
      label: 'Pilotage',
      items: [
        { path: '/tableau-de-bord', icon: LayoutDashboard, label: "Vue d'ensemble", adminOnly: true },
        { path: '/carte', icon: MapPin, label: 'Carte des interventions' },
        { path: '/interventions', icon: ClipboardList, label: 'Interventions' },
        { path: '/reverdissement', icon: TreePine, label: 'Reverdissement' }
      ]
    },
    {
      label: 'Green Rewards & terrain',
      items: [
        { path: '/green-rewards', icon: Gift, label: 'Green Rewards' },
        { path: '/plantes', icon: TreePine, label: 'Plantes & arbres' },
        { path: '/scan-arbre', icon: QrCode, label: 'Scanner un arbre' },
        { path: '/salubrite', icon: Trash2, label: 'Salubrité' },
        { path: '/mobilisation', icon: Users, label: 'Mobilisation citoyenne' },
        { path: '/equipes', icon: UserCog, label: 'Équipes' }
      ]
    },
    {
      label: 'Ressources',
      items: [
        { path: '/messages', icon: MessageCircle, label: 'Messages', badge: unreadTotal },
        { path: '/rapports', icon: FileText, label: 'Rapports' },
        { path: '/utilisateurs', icon: ShieldCheck, label: 'Utilisateurs', permission: 'users.read' },
        { path: '/parametres', icon: Settings, label: 'Paramètres' },
        ...(user ? [{ path: '/compte', icon: User, label: 'Mon compte' }] : [])
      ]
    }
  ]
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => (!item.adminOnly || isAdmin) && (!item.permission || can(item.permission))
      )
    }))
    .filter((section) => section.items.length > 0);

  return (
    <>
      {/* Voile mobile */}
      {isOpen && (
        <button
          type="button"
          aria-label="Fermer le menu"
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex w-[17.5rem] flex-col
          border-r border-white/5 bg-gradient-to-b from-[#0B3B2E] via-[#0B3A2D] to-[#071F19]
          text-white shadow-2xl shadow-emerald-950/30
          transform transition-transform duration-300 ease-out
          lg:static lg:translate-x-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* En-tête marque */}
        <div className="relative overflow-hidden px-5 pb-4 pt-5">
          <div className="pointer-events-none absolute -right-12 -top-16 h-36 w-36 rounded-full bg-emerald-400/15 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <Logo size="default" variant="light" />
              <p className="mt-2 text-[11px] font-medium leading-relaxed text-emerald-50/55">
                Plateforme citoyenne de gestion environnementale
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-emerald-50/70 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Fermer le menu"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Action rapide */}
        <div className="px-4 pb-2">
          {canWrite ? (
            <NavLink
              to="/interventions"
              onClick={onClose}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2.5 text-sm font-bold text-naatal-green-dark shadow-lg shadow-emerald-950/25 transition-all duration-200 hover:brightness-105 active:scale-[0.99]"
            >
              <Plus size={17} strokeWidth={2.6} />
              <span>Nouvelle intervention</span>
            </NavLink>
          ) : (
            <span className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs font-medium text-emerald-50/65">
              <Lock size={15} />
              Accès en lecture seule
            </span>
          )}
        </div>

        {/* Navigation par sections */}
        <nav className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-3">
          {sections.map((section) => (
            <div key={section.label}>
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-100/35">
                {section.label}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/tableau-de-bord'}
                    onClick={onClose}
                    className={({ isActive }) => `
                      group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200
                      ${
                        isActive
                          ? 'bg-white/[0.11] font-semibold text-white shadow-inner shadow-white/5'
                          : 'font-medium text-emerald-50/65 hover:bg-white/[0.06] hover:text-white'
                      }
                    `}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-emerald-300" />
                        )}
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                            isActive
                              ? 'bg-emerald-300/15 text-emerald-300'
                              : 'text-emerald-100/55 group-hover:text-emerald-200'
                          }`}
                        >
                          <item.icon size={18} strokeWidth={isActive ? 2.3 : 2} />
                        </span>
                        <span className="flex-1 truncate">{item.label}</span>
                        {Number(item.badge) > 0 && (
                          <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-emerald-300 px-1.5 py-0.5 text-[10px] font-bold text-naatal-green-dark">
                            {Number(item.badge) > 99 ? '99+' : item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Pied de barre : contexte programme */}
        <div className="p-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-sm">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-300/15 text-emerald-300">
                <Leaf size={16} />
              </span>
              <div className="min-w-0 text-xs">
                <p className="truncate font-semibold text-white" title={programme?.coordination || undefined}>
                  {programme?.initiative || 'Ville de Dakar'}
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-50/50">
                  {organisation}{campagne ? ` · Campagne ${campagne.dureeJours} jours` : ''}
                </p>
                <p
                  className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-300/10 px-2 py-0.5 text-[10px] font-medium text-emerald-200"
                  title={campagne ? `Du ${formatDateShortFr(campagne.dateDebut)} au ${formatDateShortFr(campagne.dateFin)}` : undefined}
                >
                  <CalendarDays size={11} />
                  {campagne?.periode || 'Période à définir'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
