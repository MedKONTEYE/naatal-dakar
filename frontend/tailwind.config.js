/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'naatal-green-dark': '#0B3B2E',
        'naatal-green': '#0E8A5F',
        'naatal-green-light': '#E4F5EC',
        'naatal-cream': '#F4F6F2',
        'naatal-sand': '#E8D8B7',
        'naatal-gold': '#C99A4B',
        'naatal-text': '#10231B',
        'naatal-ink': '#081C16',
        'naatal-muted': '#5F7269',
        'naatal-surface': '#FBFCFA',
      },
      fontFamily: {
        'inter': ['Inter', 'sans-serif'],
        'display': ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        'serif': ['"Fraunces"', 'Georgia', 'Cambria', 'serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(11, 59, 46, 0.04), 0 8px 24px -12px rgba(11, 59, 46, 0.14)',
        card: '0 1px 2px rgba(11, 59, 46, 0.04), 0 14px 36px -18px rgba(11, 59, 46, 0.2)',
        elevated: '0 28px 70px -28px rgba(11, 59, 46, 0.32)',
        glow: '0 0 0 1px rgba(14, 138, 95, 0.12), 0 20px 50px -22px rgba(14, 138, 95, 0.48)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96) translateY(8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scan-line': {
          '0%, 100%': { transform: 'translateY(0)', opacity: '0.4' },
          '50%': { transform: 'translateY(180px)', opacity: '1' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.6' },
          '70%': { transform: 'scale(1.35)', opacity: '0' },
          '100%': { transform: 'scale(1.35)', opacity: '0' },
        },
        'check-pop': {
          '0%': { transform: 'scale(0.4)', opacity: '0' },
          '60%': { transform: 'scale(1.08)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'draw-check': {
          '0%': { strokeDashoffset: '48' },
          '100%': { strokeDashoffset: '0' },
        },
        'float-soft': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'confetti-fall': {
          '0%': { transform: 'translate3d(0, -10px, 0) rotate(0deg)', opacity: '0' },
          '15%': { opacity: '1' },
          '100%': { transform: 'translate3d(var(--tw-translate-x, 0), 130px, 0) rotate(280deg)', opacity: '0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.35s ease-out both',
        'scale-in': 'scale-in 0.25s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-up': 'slide-up 0.4s cubic-bezier(0.22, 1, 0.36, 1) both',
        'scan-line': 'scan-line 2.4s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 1.8s cubic-bezier(0.2, 0.6, 0.4, 1) infinite',
        'check-pop': 'check-pop 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
        'draw-check': 'draw-check 0.55s ease-out 0.15s both',
        'float-soft': 'float-soft 5s ease-in-out infinite',
        'shimmer': 'shimmer 2.2s linear infinite',
        'confetti-fall': 'confetti-fall 1.6s ease-out both',
      },
    },
  },
  plugins: [],
};
