import React from 'react';
import logo from '../logo.png';

const Logo = ({ size = 'default', variant = 'dark' }) => {
  const sizes = {
    small: 'h-8',
    default: 'h-11',
    large: 'h-14'
  };

  const isLight = variant === 'light';

  return (
    <div className="flex items-center gap-3">
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-2xl bg-white p-1 ${
          isLight
            ? 'shadow-lg shadow-emerald-950/25 ring-1 ring-white/20'
            : 'shadow-sm ring-1 ring-slate-100'
        }`}
      >
        <img
          src={logo}
          alt="Logo Naatal Dakar"
          className={`${sizes[size]} w-auto rounded-xl object-contain`}
        />
      </span>
      <div className="flex flex-col">
        <span
          className={`font-display text-lg font-extrabold leading-tight tracking-tight ${
            isLight ? 'text-white' : 'text-naatal-green-dark'
          }`}
        >
          NAATAL
        </span>
        <span
          className={`text-[11px] font-bold uppercase leading-tight tracking-[0.2em] -mt-0.5 ${
            isLight ? 'text-emerald-300' : 'text-naatal-green'
          }`}
        >
          Dakar
        </span>
      </div>
    </div>
  );
};

export default Logo;
