import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronRight,
  LayoutDashboard,
  LogIn,
  Menu,
  UserPlus,
  X
} from 'lucide-react';
import { NAV_LINKS } from './homeData';
import { btnPrimary, btnOutline } from './homeStyles';
import logo from '../../logo.png';

const HomeHeader = ({ programmeName, initiative, organisation, user, workspacePath }) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);

      const offset = 160;
      let current = '';
      NAV_LINKS.forEach(({ section }) => {
        const element = document.getElementById(section);
        if (element && element.getBoundingClientRect().top <= offset) {
          current = section;
        }
      });
      setActiveSection(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled || menuOpen
          ? 'border-b border-emerald-950/[0.07] bg-white/90 shadow-[0_18px_40px_-30px_rgba(6,37,29,0.55)] backdrop-blur-xl'
          : 'border-b border-transparent bg-[#F5F6F1]/80 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={closeMenu}
          aria-label={`${programmeName} — Accueil`}
          className="group flex min-w-0 items-center gap-3 rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
        >
          <img
            src={logo}
            alt=""
            className="h-11 w-11 shrink-0 rounded-[14px] object-cover shadow-soft ring-1 ring-emerald-950/10 transition-transform duration-300 group-hover:scale-[1.04]"
          />
          <span className="min-w-0">
            <span className="block truncate font-display text-[17px] font-extrabold leading-none tracking-tight text-naatal-ink sm:text-lg">
              {programmeName}
            </span>
            <span className="mt-1 block truncate text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              {initiative} · {organisation}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Navigation principale">
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.section;
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'location' : undefined}
                className={`rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20 ${
                  isActive
                    ? 'bg-emerald-50 text-naatal-green-dark shadow-[inset_0_0_0_1px_rgba(14,138,95,0.14)]'
                    : 'text-slate-600 hover:bg-white hover:text-naatal-green-dark'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <Link
              to={workspacePath}
              className={`${btnPrimary} hidden !px-4 !py-2.5 sm:inline-flex`}
            >
              <LayoutDashboard size={16} />
              Mon espace
              <ArrowUpRight size={15} />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className={`${btnOutline} hidden !bg-white !px-4 !py-2.5 sm:inline-flex`}
              >
                <LogIn size={16} />
                Se connecter
              </Link>
              <Link
                to="/login?mode=register"
                className={`${btnPrimary} hidden !px-4 !py-2.5 sm:inline-flex`}
              >
                <UserPlus size={16} />
                Créer un compte
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-950/10 bg-white text-slate-700 shadow-soft transition-colors hover:border-naatal-green/30 hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20 lg:hidden"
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
          className="max-h-[calc(100dvh-4.5rem)] animate-fade-in overflow-y-auto border-t border-emerald-950/[0.07] bg-white/95 px-4 pb-6 pt-3 shadow-[0_24px_50px_-28px_rgba(6,37,29,0.5)] backdrop-blur-xl sm:px-6 lg:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label="Navigation mobile">
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.section;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  aria-current={isActive ? 'location' : undefined}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20 ${
                    isActive
                      ? 'bg-emerald-50 text-naatal-green-dark'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-naatal-green-dark'
                  }`}
                >
                  {link.label}
                  <ChevronRight
                    size={16}
                    className={isActive ? 'text-naatal-green' : 'text-slate-400'}
                  />
                </a>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-emerald-950/[0.07] pt-4">
            {user ? (
              <Link
                to={workspacePath}
                onClick={closeMenu}
                className={`${btnPrimary} w-full`}
              >
                <LayoutDashboard size={17} />
                Accéder à mon espace
                <ArrowUpRight size={16} />
              </Link>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Link to="/login" onClick={closeMenu} className={`${btnOutline} !bg-white`}>
                  <LogIn size={17} />
                  Se connecter
                </Link>
                <Link
                  to="/login?mode=register"
                  onClick={closeMenu}
                  className={btnPrimary}
                >
                  <UserPlus size={17} />
                  Créer un compte
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default HomeHeader;
