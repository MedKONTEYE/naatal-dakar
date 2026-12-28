import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, ShieldCheck } from 'lucide-react';
import { NAV_LINKS, PILLARS } from './homeData';
import logo from '../../logo.png';

const linkClass =
  'rounded text-sm text-emerald-50/60 transition-colors hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/30';

const columnTitleClass =
  'font-display text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-100/55';

const HomeFooter = ({
  programmeName,
  initiative,
  organisation,
  coordination,
  user,
  workspacePath
}) => {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-[#051C16] text-emerald-50/65">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-amber-400/[0.06] blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-14 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.55fr_0.85fr_0.95fr_0.95fr]">
          <div>
            <Link
              to="/"
              aria-label={`${programmeName} — Accueil`}
              className="inline-flex items-center gap-3 rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/30"
            >
              <img
                src={logo}
                alt=""
                className="h-11 w-11 shrink-0 rounded-[14px] object-cover shadow-soft ring-1 ring-white/15"
              />
              <span>
                <span className="block font-display text-lg font-extrabold leading-none tracking-tight text-white">
                  {programmeName}
                </span>
                <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200/60">
                  {initiative} · {organisation}
                </span>
              </span>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-emerald-50/55">
              Plateforme citoyenne de gestion environnementale : reverdissement, salubrité et
              mobilisation citoyenne.
            </p>

            <div className="mt-5 flex items-start gap-2.5 text-xs leading-relaxed text-emerald-50/55">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
              <span>{coordination}</span>
            </div>
          </div>

          <div>
            <p className={columnTitleClass}>Explorer</p>
            <ul className="mt-4 space-y-3">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={linkClass}>
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a href="#acces" className={linkClass}>
                  Comment participer
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className={columnTitleClass}>Le programme</p>
            <ul className="mt-4 space-y-3">
              {PILLARS.map((pillar, index) => (
                <li key={pillar.id}>
                  <a href="#piliers" className={`${linkClass} inline-flex items-center gap-2.5`}>
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        ['bg-emerald-400', 'bg-sky-400', 'bg-amber-400'][index]
                      }`}
                    />
                    {pillar.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className={columnTitleClass}>Accès</p>
            <ul className="mt-4 space-y-3">
              {user ? (
                <>
                  <li>
                    <Link to={workspacePath} className={linkClass}>
                      Mon espace
                    </Link>
                  </li>
                  <li>
                    <Link to="/green-rewards" className={linkClass}>
                      Green Rewards
                    </Link>
                  </li>
                  <li>
                    <Link to="/compte" className={linkClass}>
                      Mon compte
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className={linkClass}>
                      Se connecter
                    </Link>
                  </li>
                  <li>
                    <Link to="/login?mode=register" className={linkClass}>
                      Créer un compte
                    </Link>
                  </li>
                  <li>
                    <Link to="/green-rewards" className={linkClass}>
                      Green Rewards
                    </Link>
                  </li>
                </>
              )}
              <li className="inline-flex items-center gap-1.5 pt-1 text-xs text-emerald-50/55">
                <ShieldCheck size={14} className="text-emerald-300" aria-hidden="true" />
                Accès sécurisé
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-emerald-50/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {initiative} · {programmeName}. Tous droits réservés.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-emerald-300" aria-hidden="true" />
              Plateforme officielle
            </span>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 rounded font-semibold text-emerald-50/70 transition-colors hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/30"
            >
              Retour en haut
              <ArrowUp size={14} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default HomeFooter;
