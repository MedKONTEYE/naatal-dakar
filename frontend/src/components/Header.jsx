import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Bell, User, LogIn, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProgramme } from '../context/ProgrammeContext';
import { useMessaging } from '../context/MessagingContext';
import { roleLabel } from '../utils/roles';

const getInitials = (name) => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'NA';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
};

const Header = ({ onMenuClick }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { programme } = useProgramme();
  const { unreadTotal } = useMessaging();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/75 px-4 py-3 backdrop-blur-xl lg:px-8">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={onMenuClick}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-naatal-green-dark lg:hidden"
            aria-label="Ouvrir le menu"
          >
            <Menu size={19} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="hidden h-2 w-2 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.12)] sm:block" />
              <h1 className="truncate font-display text-base font-bold text-naatal-green-dark sm:text-lg">
                {programme?.nom || 'NAATAL DAKAR'}
              </h1>
            </div>
            <p className="hidden max-w-md truncate text-xs text-slate-500 sm:block">
              {programme?.coordination || 'Programme de gestion environnementale'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <Link
            to="/messages"
            className="relative rounded-xl border border-transparent p-2 text-slate-500 transition-colors hover:border-slate-200 hover:bg-white hover:text-naatal-green-dark"
            aria-label={unreadTotal > 0 ? `Messages, ${unreadTotal} non lus` : 'Messages'}
            title="Messages"
          >
            <Bell size={19} />
            {unreadTotal > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-naatal-green px-1 py-0.5 text-[10px] font-bold text-white ring-2 ring-white">
                {unreadTotal > 99 ? '99+' : unreadTotal}
              </span>
            ) : (
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-slate-300" />
            )}
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-1 border-l border-slate-200 pl-2 sm:pl-3">
              <Link
                to="/compte"
                className="flex items-center gap-2.5 rounded-xl px-1.5 py-1.5 transition-colors hover:bg-white"
                title="Mon compte"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-naatal-green to-naatal-green-dark text-xs font-bold text-white shadow-sm">
                  {getInitials(user.nom)}
                </div>
                <div className="hidden md:block">
                  <p className="max-w-[140px] truncate text-sm font-semibold text-slate-900">
                    {user.nom}
                  </p>
                  <p className="text-[11px] font-medium text-naatal-green">{roleLabel(user.role)}</p>
                </div>
              </Link>
              <button
                onClick={handleLogout}
                className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                title="Se déconnecter"
                aria-label="Se déconnecter"
              >
                <LogOut size={17} />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-2 rounded-xl bg-naatal-green px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-naatal-green-dark"
            >
              <LogIn size={16} />
              <span className="hidden sm:inline">Se connecter</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
