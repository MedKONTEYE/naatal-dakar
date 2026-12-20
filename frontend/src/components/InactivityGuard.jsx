import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const INACTIVITY_MS = 10 * 60 * 1000;
const STORAGE_KEY = 'naatal_last_activity';
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'wheel'];

/**
 * Déconnexion automatique après 10 minutes sans activité.
 * Le minuteur est partagé entre les onglets via localStorage et le backend
 * applique la même limite côté serveur (SESSION_INACTIVITY_MINUTES=10).
 */
const InactivityGuard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const lastActivityRef = useRef(Date.now());
  const lastPersistRef = useRef(0);
  const loggingOutRef = useRef(false);
  const logoutRef = useRef(logout);

  useEffect(() => {
    logoutRef.current = logout;
  }, [logout]);

  const readStoredActivity = useCallback(() => {
    const stored = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(stored) && stored > 0 && stored <= Date.now() + 60 * 1000
      ? stored
      : null;
  }, []);

  useEffect(() => {
    if (!user) {
      localStorage.removeItem(STORAGE_KEY);
      return undefined;
    }

    const stored = readStoredActivity();
    lastActivityRef.current = stored || Date.now();
    if (!stored) {
      localStorage.setItem(STORAGE_KEY, String(lastActivityRef.current));
    }

    let stopped = false;
    const finishSession = async () => {
      if (stopped || loggingOutRef.current) return;
      stopped = true;
      loggingOutRef.current = true;
      try {
        await logoutRef.current();
      } finally {
        localStorage.removeItem(STORAGE_KEY);
        loggingOutRef.current = false;
        navigate('/login', { replace: true, state: { reason: 'inactivity' } });
      }
    };

    if (Date.now() - lastActivityRef.current >= INACTIVITY_MS) {
      finishSession();
      return () => {
        stopped = true;
      };
    }

    const onActivity = () => {
      const now = Date.now();
      lastActivityRef.current = now;
      if (now - lastPersistRef.current >= 5000) {
        lastPersistRef.current = now;
        localStorage.setItem(STORAGE_KEY, String(now));
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') onActivity();
    };

    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY) return;
      const value = Number(event.newValue);
      if (Number.isFinite(value) && value > 0) {
        lastActivityRef.current = Math.max(lastActivityRef.current, value);
      }
    };

    ACTIVITY_EVENTS.forEach((eventName) =>
      window.addEventListener(eventName, onActivity, { passive: true })
    );
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('storage', onStorage);

    const check = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current >= INACTIVITY_MS) {
        finishSession();
      }
    }, 1000);

    return () => {
      stopped = true;
      window.clearInterval(check);
      ACTIVITY_EVENTS.forEach((eventName) =>
        window.removeEventListener(eventName, onActivity)
      );
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [user, navigate, readStoredActivity]);

  return null;
};

export default InactivityGuard;
