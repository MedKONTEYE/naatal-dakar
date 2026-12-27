import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Lock,
  Mail,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  User,
  UserPlus,
  Phone,
  Eye,
  EyeOff,
  TreePine,
  Trash2,
  Users,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProgramme } from '../context/ProgrammeContext';
import logo from '../logo.png';

const PILLARS = [
  { icon: TreePine, label: 'Reverdissement de Dakar' },
  { icon: Trash2, label: 'Salubrité et gestion des déchets' },
  { icon: Users, label: 'Mobilisation citoyenne' }
];

const Login = () => {
  const { login, register, user, isAdmin } = useAuth();
  const { programme } = useProgramme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const fromPath = from ? `${from.pathname}${from.search || ''}${from.hash || ''}` : '';
  const workspacePath = isAdmin ? '/tableau-de-bord' : '/interventions';
  const redirectTo = fromPath || workspacePath;

  const [mode, setMode] = useState(() => (
    new URLSearchParams(location.search).get('mode') === 'register' ? 'register' : 'login'
  ));
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [focusPassword, setFocusPassword] = useState(false);
  const passwordRef = useRef(null);

  const isRegister = mode === 'register';
  const programmeName = programme?.nom || 'NAATAL DAKAR';

  useEffect(() => {
    if (user) navigate(redirectTo, { replace: true });
  }, [user, navigate, redirectTo]);

  useEffect(() => {
    if (location.state?.reason === 'inactivity') {
      setNotice('Session fermée automatiquement après 10 minutes d’inactivité.');
    }
  }, [location.state]);

  // Après l'inscription, on bascule sur l'onglet connexion : le focus est
  // placé sur le mot de passe pour que l'utilisateur n'ait plus qu'à le saisir.
  useEffect(() => {
    if (!focusPassword) return;
    passwordRef.current?.focus();
    setFocusPassword(false);
  }, [focusPassword]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setNotice('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    navigate(
      { pathname: '/login', search: nextMode === 'register' ? '?mode=register' : '' },
      { replace: true, state: location.state }
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');

    if (isRegister && password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ nom, email, telephone, password, confirmPassword });
        // Compte créé : on ne connecte pas automatiquement, on revient à
        // l'onglet de connexion avec l'email déjà renseigné.
        setMode('login');
        setNom('');
        setTelephone('');
        setPassword('');
        setConfirmPassword('');
        setShowPassword(false);
        setNotice('Inscription confirmée ! Votre compte a bien été créé. Connectez-vous avec votre email et votre mot de passe.');
        setFocusPassword(true);
      } else {
        const loggedUser = await login(email, password);
        const adminRoles = ['super_admin', 'administrateur'];
        const target = fromPath
          || (adminRoles.includes(loggedUser.role) ? '/tableau-de-bord' : '/interventions');
        navigate(target, { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message
          || (isRegister
            ? 'Création du compte impossible. Vérifiez les informations saisies.'
            : 'Connexion impossible. Vérifiez vos identifiants.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = 'w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl bg-white text-sm text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:ring-4 focus:ring-naatal-green/10 focus:border-naatal-green transition-all placeholder:text-slate-400';
  const passwordInputClass = 'w-full pl-10 pr-11 py-3 border border-slate-200 rounded-xl bg-white text-sm text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:ring-4 focus:ring-naatal-green/10 focus:border-naatal-green transition-all placeholder:text-slate-400';

  const brandMark = (
    <div className="flex items-center gap-3">
      <span className="inline-flex shrink-0 items-center justify-center rounded-2xl bg-white p-1 shadow-lg shadow-emerald-950/25 ring-1 ring-white/20">
        <img
          src={logo}
          alt="Logo Naatal Dakar"
          className="h-14 w-auto rounded-xl object-contain"
        />
      </span>
      <div>
        <p className="font-display text-lg font-extrabold tracking-tight leading-tight">{programmeName}</p>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-200/80">
          Ville de Dakar · DPDD
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-naatal-cream lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Panneau institutionnel */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-naatal-green-dark via-[#0B4234] to-[#071F19] text-white p-10 xl:p-14">
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-[28rem] w-[28rem] rounded-full bg-teal-400/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,0.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.6)_1px,transparent_1px)] [background-size:44px_44px]" />

        <div className="relative">{brandMark}</div>

        <div className="relative max-w-lg py-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50">
            <ShieldCheck size={14} className="text-emerald-300" />
            Plateforme officielle
          </span>

          <h1 className="mt-6 font-display text-3xl font-extrabold leading-tight tracking-tight xl:text-4xl">
            Agir ensemble pour une ville plus verte et plus propre.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-emerald-50/70 xl:text-base">
            {programme?.description
              || 'Suivi du reverdissement, de la salubrité et de la mobilisation citoyenne de la Ville de Dakar.'}
          </p>

          <ul className="mt-8 space-y-3">
            {PILLARS.map((pillar) => (
              <li key={pillar.label} className="flex items-center gap-3 text-sm text-emerald-50/85">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-emerald-200">
                  <pillar.icon size={18} />
                </span>
                {pillar.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative text-xs text-emerald-50/55">
          <p className="font-medium text-emerald-50/80">
            {programme?.coordination || 'Direction de la Planification et du Développement Durable'}
          </p>
          <p className="mt-1">
            {programme?.initiative || 'Initiative de la Ville de Dakar'} · {new Date().getFullYear()}
          </p>
        </div>
      </aside>

      {/* Formulaire */}
      <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-4 inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-sm font-medium text-slate-500 transition-colors hover:text-naatal-green-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20"
          >
            <ArrowLeft size={16} />
            Retour à l’accueil
          </Link>
          <div className="lg:hidden mb-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex shrink-0 items-center justify-center rounded-2xl bg-white p-1 shadow-glow ring-1 ring-slate-100">
                <img
                  src={logo}
                  alt="Logo Naatal Dakar"
                  className="h-12 w-auto rounded-xl object-contain"
                />
              </span>
              <div>
                <p className="font-display text-lg font-extrabold text-naatal-green-dark leading-tight">{programmeName}</p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Ville de Dakar · DPDD
                </p>
              </div>
            </div>
          </div>

          <div className="premium-card overflow-hidden">
            <div className="px-6 pt-7 sm:px-8">
              <div className="flex items-center gap-2 text-naatal-green">
                <ShieldCheck size={19} />
                <span className="text-xs font-bold uppercase tracking-[0.16em]">
                  {isRegister ? 'Nouveau compte' : 'Espace sécurisé'}
                </span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900">
                {isRegister ? 'Créer votre compte' : 'Connexion à votre espace'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                {isRegister
                  ? 'Renseignez vos informations pour rejoindre la plateforme.'
                  : 'Identifiez-vous pour accéder aux tableaux de bord et aux données du programme.'}
              </p>
            </div>

            <div className="mx-6 mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100/80 p-1 sm:mx-8">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all ${
                  !isRegister
                    ? 'bg-white text-naatal-green-dark shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Lock size={16} />
                Se connecter
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all ${
                  isRegister
                    ? 'bg-white text-naatal-green-dark shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <UserPlus size={16} />
                Créer un compte
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6 sm:p-8">
              {notice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start gap-3 text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg p-3"
                >
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-600" />
                  <span>{notice}</span>
                </div>
              )}

              {isRegister && (
                <div>
                  <label htmlFor="nom" className="block text-sm font-medium text-gray-700 mb-1">Nom complet</label>
                  <div className="relative">
                    <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      id="nom"
                      name="nom"
                      type="text"
                      required
                      minLength={2}
                      maxLength={150}
                      autoComplete="name"
                      value={nom}
                      onChange={(event) => setNom(event.target.value)}
                      className={inputClass}
                      placeholder="Prénom et nom"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete={isRegister ? 'email' : 'username'}
                    maxLength={190}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={inputClass}
                    placeholder="vous@exemple.com"
                  />
                </div>
              </div>

              {isRegister && (
                <div>
                  <label htmlFor="telephone" className="block text-sm font-medium text-gray-700 mb-1">
                    Téléphone <span className="text-gray-400 font-normal">(facultatif)</span>
                  </label>
                  <div className="relative">
                    <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      id="telephone"
                      name="telephone"
                      type="tel"
                      maxLength={30}
                      autoComplete="tel"
                      value={telephone}
                      onChange={(event) => setTelephone(event.target.value)}
                      className={inputClass}
                      placeholder="+221 77 000 00 00"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    id="password"
                    name="password"
                    ref={passwordRef}
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    minLength={isRegister ? 8 : undefined}
                    maxLength={isRegister ? 8 : 72}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={passwordInputClass}
                    placeholder={isRegister ? 'Choisissez un mot de passe' : 'Votre mot de passe'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 rounded"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {isRegister && (
                  <p className="text-xs text-gray-500 mt-1.5">
                    8 caractères exactement, avec une majuscule, une minuscule, un chiffre et un caractère spécial.
                  </p>
                )}
              </div>

              {isRegister && (
                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                    Confirmer le mot de passe
                  </label>
                  <div className="relative">
                    <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={8}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      className={inputClass}
                      placeholder="Saisissez à nouveau le mot de passe"
                    />
                  </div>
                </div>
              )}

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-3 text-base"
              >
                {submitting
                  ? (isRegister ? 'Création du compte...' : 'Connexion...')
                  : (isRegister ? 'Créer mon compte' : 'Se connecter')}
                {!submitting && (isRegister ? <UserPlus size={18} /> : <ArrowRight size={18} />)}
              </button>

              <p className="text-center text-xs text-gray-500">
                {isRegister
                  ? 'Un nouveau compte dispose d’un accès en lecture seule. Un administrateur peut ensuite modifier vos droits.'
                  : 'Accès réservé aux agents, partenaires et citoyens disposant d’un compte.'}
              </p>
            </form>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-500 mt-4 px-1">
            <span>© {new Date().getFullYear()} Ville de Dakar</span>
            <span>Accès sécurisé</span>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
