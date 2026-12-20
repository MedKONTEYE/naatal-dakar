import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Bus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Droplets,
  Gift,
  History,
  Leaf,
  Receipt,
  RefreshCw,
  ScanLine,
  Scissors,
  ShoppingBag,
  Sparkles,
  Store,
  Target,
  Trash2,
  TreePine,
  Trophy,
  Utensils,
  Wrench,
  XCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const INTERVENTION_META = {
  arroser: {
    label: 'Arrosage',
    rewardKey: 'arroser_arbre',
    icon: Droplets,
    iconClass: 'bg-sky-50 text-sky-600',
    description: 'Offrir de l’eau à un arbre pour favoriser sa croissance.'
  },
  entretien: {
    label: 'Entretien',
    rewardKey: 'entretenir_arbre',
    icon: Scissors,
    iconClass: 'bg-emerald-50 text-emerald-600',
    description: 'Désherber, pailler ou tailler un arbre planté.'
  },
  reboisement: {
    label: 'Reboisement',
    rewardKey: 'reboisement',
    icon: TreePine,
    iconClass: 'bg-naatal-green-light text-naatal-green-dark',
    description: 'Participer à une plantation ou à une transplantation.'
  },
  nettoyage: {
    label: 'Nettoyage collectif',
    rewardKey: 'nettoyage_collectif',
    icon: Trash2,
    iconClass: 'bg-amber-50 text-amber-600',
    description: 'Nettoyer les abords d’un arbre ou d’un site planté.'
  }
};

const PARTNER_TYPE_META = {
  transport: { label: 'Transport', icon: Bus, className: 'bg-blue-50 text-blue-700' },
  boutique: { label: 'Boutique', icon: Store, className: 'bg-emerald-50 text-emerald-700' },
  restaurant: { label: 'Restaurant', icon: Utensils, className: 'bg-orange-50 text-orange-700' },
  commerce: { label: 'Commerce', icon: ShoppingBag, className: 'bg-purple-50 text-purple-700' },
  service: { label: 'Service', icon: Wrench, className: 'bg-slate-100 text-slate-700' }
};

const STATUS_META = {
  en_attente: {
    label: 'En attente',
    icon: Clock,
    className: 'bg-amber-100 text-amber-700'
  },
  valide: {
    label: 'Validée',
    icon: CheckCircle2,
    className: 'bg-green-100 text-green-700'
  },
  refuse: {
    label: 'Refusée',
    icon: XCircle,
    className: 'bg-red-100 text-red-700'
  }
};

const TABS = [
  { id: 'spend', label: 'Dépenser mes points', icon: Store },
  { id: 'earn', label: 'Gagner des points', icon: Leaf },
  { id: 'history', label: 'Historique', icon: History },
  { id: 'badges', label: 'Défis & badges', icon: Award }
];

const parseDateValue = (value) => {
  if (!value) return null;
  let normalized = value;
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) normalized = `${value}T00:00:00`;
    else if (value.includes(' ') && !value.includes('T')) normalized = value.replace(' ', 'T');
  }
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
  const date = parseDateValue(value);
  if (!date) return '—';
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatDateTime = (value) => {
  const date = parseDateValue(value);
  if (!date) return '—';
  return `${date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })} à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
};

const formatNumber = (value) =>
  new Intl.NumberFormat('fr-FR').format(Math.max(0, Math.round(Number(value) || 0)));

const formatFcfa = (value) =>
  `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(
    Math.max(0, Number(value) || 0)
  )} FCFA`;

const getPartnerMeta = (type) =>
  PARTNER_TYPE_META[type] || { label: 'Partenaire', icon: Store, className: 'bg-gray-100 text-gray-700' };

const GreenRewards = () => {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('spend');

  const [wallet, setWallet] = useState(null);
  const [pending, setPending] = useState({ count: 0, points: 0 });
  const [rewards, setRewards] = useState(null);
  const [partners, setPartners] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [txPage, setTxPage] = useState(1);
  const [txTotalPages, setTxTotalPages] = useState(1);
  const [txTotal, setTxTotal] = useState(0);
  const [txType, setTxType] = useState('');
  const [txLoading, setTxLoading] = useState(false);
  const [interventions, setInterventions] = useState([]);
  const [badges, setBadges] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [payments, setPayments] = useState([]);
  const [ranking, setRanking] = useState([]);

  const [selectedPartner, setSelectedPartner] = useState(null);
  const [pointsToRedeem, setPointsToRedeem] = useState('10');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadTransactions = useCallback(
    async (page = 1, type = '') => {
      if (!user) return;
      setTxLoading(true);
      try {
        const response = await axios.get('/api/eco-wallets/transactions', {
          params: { page, limit: 10, ...(type ? { type } : {}) }
        });
        setTransactions(response.data?.data || []);
        setTxPage(response.data?.page || page);
        setTxTotalPages(response.data?.totalPages || 1);
        setTxTotal(response.data?.total || 0);
      } catch (error) {
        setFeedback({
          type: 'error',
          text:
            error.response?.data?.message || "Impossible de charger l'historique des transactions."
        });
      } finally {
        setTxLoading(false);
      }
    },
    [user]
  );

  const loadOverview = useCallback(
    async ({ silent = false } = {}) => {
      if (!user) return;
      if (silent) setRefreshing(true);
      else setLoading(true);

      const results = await Promise.allSettled([
        axios.get('/api/eco-wallets'),
        axios.get('/api/eco-wallets/transactions', { params: { page: 1, limit: 10 } }),
        axios.get('/api/admin/eco/rewards'),
        axios.get('/api/partners'),
        axios.get('/api/tree-interventions/mine', { params: { limit: 20 } }),
        axios.get('/api/citizen-badges/challenges/available'),
        axios.get('/api/payments/mine', { params: { limit: 10 } }),
        axios.get('/api/ranking', { params: { type: 'points', limite: 5 } })
      ]);

      const [
        walletRes,
        txRes,
        rewardsRes,
        partnersRes,
        interventionsRes,
        badgesRes,
        paymentsRes,
        rankingRes
      ] = results;

      if (walletRes.status === 'fulfilled') {
        const payload = walletRes.value.data?.data;
        setWallet(payload?.wallet || null);
        setPending(payload?.pending || { count: 0, points: 0 });
      } else if (!silent) {
        setFeedback({
          type: 'error',
          text:
            walletRes.reason?.response?.data?.message ||
            'Impossible de charger votre portefeuille Green Rewards.'
        });
      }

      if (txRes.status === 'fulfilled') {
        setTransactions(txRes.value.data?.data || []);
        setTxPage(txRes.value.data?.page || 1);
        setTxTotalPages(txRes.value.data?.totalPages || 1);
        setTxTotal(txRes.value.data?.total || 0);
      }
      if (rewardsRes.status === 'fulfilled') setRewards(rewardsRes.value.data?.data || null);
      if (partnersRes.status === 'fulfilled') setPartners(partnersRes.value.data?.data || []);
      if (interventionsRes.status === 'fulfilled') {
        setInterventions(interventionsRes.value.data?.data || []);
      }
      if (badgesRes.status === 'fulfilled') {
        const data = badgesRes.value.data?.data;
        setBadges(data?.badges_obtenus || []);
        setChallenges(data?.defis_disponibles || []);
      }
      if (paymentsRes.status === 'fulfilled') setPayments(paymentsRes.value.data?.data || []);
      if (rankingRes.status === 'fulfilled') {
        setRanking(rankingRes.value.data?.data?.classement || []);
      }

      if (silent) setRefreshing(false);
      else setLoading(false);
    },
    [user]
  );

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    loadOverview();
  }, [user, loadOverview]);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => setFeedback(null), 7000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const solde = Number(wallet?.solde_points || 0);
  const totalGagne = Number(wallet?.total_gagne || 0);
  const totalDepense = Number(wallet?.total_depense || 0);
  const tauxConversion = Number(rewards?.conversion_points_fcfa ?? 1);
  const pendingPoints = Number(pending?.points || 0);
  const pendingCount = Number(pending?.count || 0);

  const convertir = useCallback(
    (pts) => Math.round(Number(pts || 0) * tauxConversion * 100) / 100,
    [tauxConversion]
  );

  const pointsValue = Number(pointsToRedeem);
  const pointsIsValid =
    Number.isInteger(pointsValue) && pointsValue > 0 && pointsValue <= solde;
  const redemptionAmount = convertir(pointsIsValid ? pointsValue : 0);

  const interventionTypes = useMemo(
    () =>
      Object.entries(INTERVENTION_META).map(([key, meta]) => ({
        key,
        ...meta,
        points: Number(rewards?.[meta.rewardKey] ?? 0)
      })),
    [rewards]
  );

  const handleSelectPartner = (partner) => {
    setSelectedPartner(partner);
    setFeedback(null);
  };

  const handleAskConfirm = () => {
    if (!selectedPartner) {
      setFeedback({ type: 'error', text: "Sélectionnez d'abord un partenaire." });
      return;
    }
    if (!pointsIsValid) {
      setFeedback({
        type: 'error',
        text:
          solde <= 0
            ? "Vous n'avez pas encore de points à convertir."
            : `Choisissez un nombre entier de points entre 1 et ${solde}.`
      });
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmRedeem = async () => {
    if (!selectedPartner || !pointsIsValid) return;
    setBusy(true);
    try {
      const response = await axios.post('/api/payments/initiate', {
        partner_id: selectedPartner.id,
        points_a_debiter: pointsValue
      });
      setFeedback({
        type: 'success',
        text:
          response.data?.message ||
          `${pointsValue} points convertis en ${formatFcfa(redemptionAmount)} chez ${selectedPartner.nom}.`
      });
      setConfirmOpen(false);
      setPointsToRedeem('10');
      await loadOverview({ silent: true });
      if (txType) await loadTransactions(1, txType);
    } catch (error) {
      setConfirmOpen(false);
      setFeedback({
        type: 'error',
        text: error.response?.data?.message || 'Erreur lors de la conversion des points.'
      });
      await loadOverview({ silent: true });
    } finally {
      setBusy(false);
    }
  };

  const handleTxFilter = (value) => {
    setTxType(value);
    loadTransactions(1, value);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-naatal-green"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Naatal Green Rewards</h1>
        <p className="text-gray-600 mt-2">Connectez-vous pour voir vos récompenses</p>
        <Link
          to="/login"
          className="inline-block mt-4 px-4 py-2 bg-naatal-green text-white rounded-lg hover:bg-naatal-green-dark"
        >
          Se connecter
        </Link>
      </div>
    );
  }

  const quickAmounts = [10, 20, 30, 50];

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="section-eyebrow">Programme de fidélité citoyen</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Green Rewards
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Gagnez des points en entretenant les arbres de Dakar, puis utilisez-les chez nos
            commerçants partenaires.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadOverview({ silent: true })}
          disabled={refreshing}
          className="btn-secondary self-start sm:self-auto"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 text-sm rounded-lg p-3 border ${
            feedback.type === 'error'
              ? 'text-red-700 bg-red-50 border-red-200'
              : 'text-green-700 bg-green-50 border-green-200'
          }`}
          role="status"
        >
          <div className="flex items-start gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline shrink-0"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Bandeau principal */}
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-naatal-green-dark via-[#0B4536] to-naatal-green p-6 text-white shadow-elevated lg:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-emerald-300/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-50">
              <Sparkles size={14} className="text-emerald-300" />
              Programme citoyen de Dakar
            </div>
            <p className="mt-4 text-sm font-medium text-emerald-100/75">Solde disponible</p>
            <p className="mt-1 font-display text-4xl font-extrabold leading-tight tracking-tight lg:text-5xl">
              {formatNumber(solde)}{' '}
              <span className="text-xl font-semibold text-emerald-100/80 lg:text-2xl">points</span>
            </p>
            <p className="mt-2 text-sm text-emerald-100/70">
              Soit environ {formatFcfa(convertir(solde))} en réductions partenaires
            </p>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
            <Link
              to="/payer-points"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-naatal-green-dark shadow-lg shadow-emerald-950/20 transition-all hover:-translate-y-0.5 hover:bg-emerald-50"
            >
              <ScanLine size={18} />
              Utiliser mes points
            </Link>
            <Link
              to="/scan-arbre"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <Leaf size={18} />
              Scanner un arbre
            </Link>
            <Link
              to="/plantes"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <TreePine size={18} />
              Inventaire végétal
            </Link>
          </div>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-naatal-green-light text-naatal-green-dark">
              <Coins size={20} />
            </span>
            <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-100">
              1 pt = {tauxConversion} FCFA
            </span>
          </div>
          <p className="mt-4 font-display text-2xl font-extrabold text-slate-900">
            {formatNumber(solde)}
          </p>
          <p className="text-sm text-slate-500">Solde de points</p>
        </div>
        <div className="surface-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock size={20} />
            </span>
            {pendingCount > 0 && (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                {pendingCount} en attente
              </span>
            )}
          </div>
          <p className="mt-4 font-display text-2xl font-extrabold text-amber-600">
            {formatNumber(pendingPoints)}
          </p>
          <p className="text-sm text-slate-500">Points en attente de validation</p>
        </div>
        <div className="surface-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Gift size={20} />
            </span>
            <ArrowUpRight className="text-emerald-500" size={18} />
          </div>
          <p className="mt-4 font-display text-2xl font-extrabold text-emerald-600">
            {formatNumber(totalGagne)}
          </p>
          <p className="text-sm text-slate-500">Points gagnés au total</p>
        </div>
        <div className="surface-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-500">
              <Store size={20} />
            </span>
            <ArrowDownRight className="text-orange-400" size={18} />
          </div>
          <p className="mt-4 font-display text-2xl font-extrabold text-orange-500">
            {formatNumber(totalDepense)}
          </p>
          <p className="text-sm text-slate-500">Points dépensés</p>
        </div>
      </div>

      {/* Onglets */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                active
                  ? 'border-naatal-green bg-naatal-green text-white shadow-[0_10px_24px_-14px_rgba(14,138,95,0.9)]'
                  : 'border-slate-200/80 bg-white text-slate-600 hover:border-naatal-green/40 hover:text-naatal-green-dark'
              }`}
            >
              <Icon size={17} />
              {tab.label}
              {tab.id === 'earn' && pendingCount > 0 && (
                <span
                  className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                    active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ONGLET DÉPENSER */}
      {activeTab === 'spend' && (
        <div className="space-y-6">
          {/* Parcours principal : scan du QR commerçant */}
          <div className="relative overflow-hidden rounded-[28px] border border-emerald-100 bg-gradient-to-br from-white via-emerald-50/40 to-naatal-green-light/70 p-5 shadow-card sm:p-6">
            <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-emerald-200/30 blur-3xl" />
            <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-naatal-green to-naatal-green-dark text-white shadow-[0_14px_28px_-14px_rgba(14,138,95,0.9)]">
                  <ScanLine size={23} />
                </span>
                <div>
                  <p className="section-eyebrow">Paiement par QR code</p>
                  <h2 className="mt-1 font-display text-xl font-extrabold text-slate-900">
                    Utiliser mes points chez un commerçant
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
                    Scannez le QR code du commerçant : le montant de l’achat, la réduction en points,
                    le reste à payer et votre nouveau solde sont calculés automatiquement.
                  </p>
                </div>
              </div>
              <Link
                to="/payer-points"
                className="btn-primary shrink-0 px-5 py-3 text-base"
              >
                <ScanLine size={18} />
                Scanner et payer
                <ChevronRight size={17} />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 surface-card p-5">
              <div className="flex items-center gap-2 mb-1">
                <Store className="text-naatal-green" size={20} />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Conversion manuelle
                </h2>
              </div>
              <p className="text-sm text-slate-500 mb-4">
                Sélectionnez l’enseigne chez laquelle utiliser vos points sans QR code de paiement.
              </p>

              {partners.length === 0 ? (
                <div className="rounded-lg bg-gray-50 border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
                  Aucun partenaire disponible pour le moment.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {partners.map((partner) => {
                    const meta = getPartnerMeta(partner.type);
                    const Icon = meta.icon;
                    const selected = selectedPartner?.id === partner.id;
                    return (
                      <button
                        key={partner.id}
                        type="button"
                        onClick={() => handleSelectPartner(partner)}
                        className={`text-left rounded-xl border p-4 transition-all ${
                          selected
                            ? 'border-naatal-green bg-naatal-green-light ring-1 ring-naatal-green'
                            : 'border-gray-200 hover:border-naatal-green hover:bg-naatal-cream'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className={`p-2 rounded-lg ${meta.className}`}>
                            <Icon size={18} />
                          </div>
                          {selected && (
                            <CheckCircle2 size={18} className="text-naatal-green shrink-0" />
                          )}
                        </div>
                        <p className="font-semibold text-gray-900 mt-3">{partner.nom}</p>
                        <p className="text-xs font-medium text-gray-500 mt-0.5">{meta.label}</p>
                        {partner.adresse && (
                          <p className="text-xs text-gray-500 mt-2">{partner.adresse}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-2 surface-card p-5 flex flex-col">
              <div className="flex items-center gap-2 mb-1">
                <Coins className="text-naatal-green" size={20} />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Convertir mes points
                </h2>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                La réduction est appliquée immédiatement chez le partenaire choisi.
              </p>

              {solde <= 0 ? (
                <div className="rounded-lg bg-naatal-cream border border-naatal-green-light p-4 text-sm text-gray-700">
                  Vous n’avez pas encore de points disponibles. Déclarez une intervention sur un
                  arbre, puis attendez sa validation pour gagner vos premiers points.
                  <Link
                    to="/scan-arbre"
                    className="mt-3 inline-flex items-center gap-2 px-3 py-2 bg-naatal-green text-white rounded-lg text-xs font-medium hover:bg-naatal-green-dark transition-colors"
                  >
                    <Leaf size={14} />
                    Scanner un arbre
                  </Link>
                </div>
              ) : (
                <>
                  <div
                    className={`rounded-lg border p-3 mb-4 ${
                      selectedPartner
                        ? 'border-naatal-green bg-naatal-green-light'
                        : 'border-dashed border-gray-300 bg-gray-50'
                    }`}
                  >
                    {selectedPartner ? (
                      <>
                        <p className="text-xs uppercase tracking-wide text-naatal-green-dark font-semibold">
                          Partenaire sélectionné
                        </p>
                        <p className="font-semibold text-gray-900 mt-1">{selectedPartner.nom}</p>
                        <p className="text-xs text-gray-600">
                          {getPartnerMeta(selectedPartner.type).label}
                          {selectedPartner.adresse ? ` • ${selectedPartner.adresse}` : ''}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-gray-500">
                        Aucun partenaire sélectionné. Choisissez-en un dans la liste.
                      </p>
                    )}
                  </div>

                  <label htmlFor="points-to-redeem" className="text-sm font-medium text-gray-700">
                    Nombre de points à convertir
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      id="points-to-redeem"
                      type="number"
                      min="1"
                      max={solde}
                      step="1"
                      value={pointsToRedeem}
                      onChange={(event) => setPointsToRedeem(event.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-naatal-green"
                    />
                    <button
                      type="button"
                      onClick={() => setPointsToRedeem(String(solde))}
                      className="px-3 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50 whitespace-nowrap"
                    >
                      Tout ({formatNumber(solde)})
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3">
                    {quickAmounts.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        disabled={solde < amount}
                        onClick={() => setPointsToRedeem(String(amount))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          Number(pointsToRedeem) === amount
                            ? 'border-naatal-green bg-naatal-green-light text-naatal-green-dark'
                            : 'border-gray-200 text-gray-700 hover:border-naatal-green'
                        } disabled:opacity-40 disabled:cursor-not-allowed`}
                      >
                        {amount} pts
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 rounded-lg bg-naatal-cream p-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Valeur de la conversion</span>
                      <span className="font-semibold text-gray-900">
                        {pointsIsValid ? formatFcfa(redemptionAmount) : '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500 mt-1">
                      <span>
                        {pointsIsValid ? `${pointsValue} point(s)` : 'Nombre de points invalide'}
                      </span>
                      <span>Taux : 1 pt = {tauxConversion} FCFA</span>
                    </div>
                  </div>

                  {!pointsIsValid && pointsToRedeem !== '' && (
                    <p className="mt-2 text-xs text-red-600">
                      Saisissez un entier compris entre 1 et {formatNumber(solde)}.
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={busy || !selectedPartner || !pointsIsValid}
                    onClick={handleAskConfirm}
                    className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-naatal-green text-white rounded-lg text-sm font-semibold hover:bg-naatal-green-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Store size={17} />
                    Convertir mes points
                  </button>
                  {!selectedPartner && (
                    <p className="mt-2 text-xs text-gray-500">
                      Sélectionnez un partenaire pour activer la conversion.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Dernières conversions */}
          {payments.length > 0 && (
            <div className="surface-card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-slate-100 p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-naatal-green-light text-naatal-green-dark">
                  <Receipt size={19} />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Mes derniers paiements
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {payments.length} transaction(s) récente(s)
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {payments.slice(0, 5).map((payment) => {
                  const isQrPayment = Boolean(
                    payment.payment_request_id || payment.montant_achat !== null
                  );
                  return (
                    <div
                      key={payment.id}
                      className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {payment.partner_name || 'Partenaire'}
                          </p>
                          {isQrPayment && (
                            <span className="rounded-full bg-naatal-green-light px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-naatal-green-dark">
                              QR commerçant
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatDateTime(payment.date_transaction)}
                        </p>
                        {isQrPayment && (
                          <p className="mt-1 text-xs text-slate-500">
                            Achat {formatFcfa(payment.montant_achat)} · Reste{' '}
                            {formatFcfa(payment.reste_a_payer)}
                            {payment.reference_paiement
                              ? ` · Réf. ${payment.reference_paiement}`
                              : ''}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <div className="sm:text-right">
                          <p className="text-sm font-bold text-orange-600">
                            -{formatNumber(payment.points_deboursees)} pts
                          </p>
                          <p className="text-xs text-slate-500">
                            {isQrPayment
                              ? `Réduction ${formatFcfa(payment.reduction_fcfa ?? payment.montant_fcfa)}`
                              : formatFcfa(payment.montant_fcfa)}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            payment.statut === 'valide'
                              ? 'bg-emerald-50 text-emerald-700'
                              : payment.statut === 'en_attente'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {payment.statut === 'valide'
                            ? 'Validée'
                            : payment.statut === 'en_attente'
                              ? 'En attente'
                              : payment.statut === 'refuse'
                                ? 'Refusée'
                                : 'Annulée'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ONGLET GAGNER */}
      {activeTab === 'earn' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl card-shadow border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-1">
              <Target className="text-naatal-green" size={20} />
              <h2 className="text-lg font-semibold text-gray-900">Barème des récompenses</h2>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Chaque intervention déclarée depuis la fiche d’un arbre est vérifiée avant le crédit
              des points.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {interventionTypes.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.key}
                    className="rounded-xl border border-gray-100 p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className={`inline-flex p-2 rounded-lg ${item.iconClass}`}>
                        <Icon size={20} />
                      </div>
                      <p className="font-semibold text-gray-900 mt-3">{item.label}</p>
                      <p className="text-xs text-gray-500 mt-1">{item.description}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-lg font-bold text-naatal-green">
                        +{formatNumber(item.points)} pts
                      </span>
                      <Link
                        to="/scan-arbre"
                        className="text-xs font-medium text-naatal-green-dark hover:underline"
                      >
                        Déclarer
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-naatal-green-light border border-naatal-green rounded-xl p-5">
            <h2 className="font-semibold text-naatal-green-dark">Comment gagner des points ?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
              {[
                {
                  step: '1',
                  title: 'Scanner l’arbre',
                  text: 'Scannez le QR code fixé sur l’arbre ou saisissez son code.'
                },
                {
                  step: '2',
                  title: 'Déclarer l’intervention',
                  text: 'Arrosage, entretien, reboisement ou nettoyage : choisissez votre action.'
                },
                {
                  step: '3',
                  title: 'Points crédités',
                  text: 'Après validation par un agent, les points rejoignent votre solde.'
                }
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-naatal-green text-white text-sm font-semibold">
                    {item.step}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-naatal-green-dark">{item.title}</p>
                    <p className="text-xs text-naatal-green-dark/80 mt-0.5">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link
              to="/scan-arbre"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-naatal-green text-white rounded-lg text-sm font-medium hover:bg-naatal-green-dark transition-colors"
            >
              <Leaf size={16} />
              Scanner un arbre
            </Link>
          </div>

          <div className="bg-white rounded-xl card-shadow border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="text-naatal-green" size={20} />
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Mes interventions</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {interventions.length > 0
                      ? `${interventions.length} intervention(s) déclarée(s)`
                      : ''}
                  </p>
                </div>
              </div>
              {pendingCount > 0 && (
                <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-medium">
                  <Clock size={13} />
                  {formatNumber(pendingPoints)} pts en attente
                </span>
              )}
            </div>

            {interventions.length === 0 ? (
              <div className="p-8 text-center">
                <Leaf size={36} className="mx-auto text-gray-300" />
                <p className="mt-3 text-sm font-medium text-gray-700">
                  Aucune intervention déclarée pour le moment
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Scannez un arbre pour déclarer votre première action écologique.
                </p>
                <Link
                  to="/scan-arbre"
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-naatal-green text-white rounded-lg text-sm font-medium hover:bg-naatal-green-dark transition-colors"
                >
                  <Leaf size={16} />
                  Scanner un arbre
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Arbre
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Intervention
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Points
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Statut
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Date
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Détail
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {interventions.map((item) => {
                      const meta = INTERVENTION_META[item.type_intervention] || {
                        label: item.type_intervention
                      };
                      const status = STATUS_META[item.statut] || {
                        label: item.statut,
                        icon: Clock,
                        className: 'bg-gray-100 text-gray-700'
                      };
                      const StatusIcon = status.icon;
                      return (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="px-5 py-4">
                            <p className="text-sm font-medium text-gray-900">
                              {item.espece || item.arbre_id}
                            </p>
                            <p className="text-xs text-gray-500">
                              {item.quartier || item.site || item.arbre_id}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-700">{meta.label}</td>
                          <td className="px-5 py-4">
                            <span
                              className={`text-sm font-semibold ${
                                item.statut === 'valide'
                                  ? 'text-green-600'
                                  : item.statut === 'refuse'
                                    ? 'text-gray-400 line-through'
                                    : 'text-amber-600'
                              }`}
                            >
                              {item.statut === 'valide' ? '+' : ''}
                              {formatNumber(item.points_accordes)} pts
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${status.className}`}
                            >
                              <StatusIcon size={13} />
                              {status.label}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-700">
                            {formatDate(item.date_intervention || item.created_at)}
                          </td>
                          <td className="px-5 py-4 text-xs text-gray-600 max-w-xs">
                            {item.statut === 'refuse'
                              ? item.motif_refus || 'Intervention refusée'
                              : item.statut === 'en_attente'
                                ? 'En cours de vérification par un agent'
                                : item.date_validation
                                  ? `Validée le ${formatDate(item.date_validation)}`
                                  : 'Validée'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ONGLET HISTORIQUE */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {payments.length > 0 && (
            <div className="surface-card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-slate-100 p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-naatal-green-light text-naatal-green-dark">
                  <Receipt size={19} />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Paiements chez les commerçants
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Détail des achats réglés par QR code et conversions
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {payments.map((payment) => {
                  const isQrPayment = Boolean(
                    payment.payment_request_id || payment.montant_achat !== null
                  );
                  return (
                    <div
                      key={payment.id}
                      className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {payment.partner_name || 'Partenaire'}
                          </p>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                            {isQrPayment ? 'QR commerçant' : 'Conversion'}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              payment.statut === 'valide'
                                ? 'bg-emerald-50 text-emerald-700'
                                : payment.statut === 'en_attente'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {payment.statut === 'valide'
                              ? 'Validé'
                              : payment.statut === 'en_attente'
                                ? 'En attente'
                                : 'Annulé'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDateTime(payment.date_transaction)}
                          {payment.reference_paiement
                            ? ` · Réf. ${payment.reference_paiement}`
                            : ` · ID ${payment.id}`}
                        </p>
                        {isQrPayment && (
                          <p className="mt-1 text-xs text-slate-500">
                            Achat {formatFcfa(payment.montant_achat)} · Réduction{' '}
                            {formatFcfa(payment.reduction_fcfa ?? payment.montant_fcfa)} · Reste{' '}
                            {formatFcfa(payment.reste_a_payer)}
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-3 rounded-2xl bg-slate-50/80 px-3 py-2.5 text-center lg:min-w-[300px]">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Points
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-orange-600">
                            -{formatNumber(payment.points_deboursees)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Réduction
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-naatal-green-dark">
                            {formatFcfa(payment.reduction_fcfa ?? payment.montant_fcfa)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Reste payé
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-slate-900">
                            {isQrPayment ? formatFcfa(payment.reste_a_payer) : '—'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="surface-card overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-naatal-green-light text-naatal-green-dark">
                  <History size={19} />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Historique des transactions
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {txTotal > 0 ? `${formatNumber(txTotal)} transaction(s)` : ''}
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5">
              {[
                { value: '', label: 'Toutes' },
                { value: 'credit', label: 'Gagnés' },
                { value: 'debit', label: 'Dépensés' }
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleTxFilter(option.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    txType === option.value
                      ? 'bg-naatal-green text-white border-naatal-green'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-naatal-green'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {txLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-naatal-green"></div>
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-8 text-center">
              <Coins size={36} className="mx-auto text-gray-300" />
              <p className="mt-3 text-sm font-medium text-gray-700">
                Aucune transaction pour le moment
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Déclarez une intervention sur un arbre pour gagner vos premiers points.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Type
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Points
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Date
                      </th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Détail
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {transactions.map((transaction) => {
                      const isCredit = transaction.type === 'credit';
                      return (
                        <tr key={transaction.id} className="hover:bg-gray-50">
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                                isCredit
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-orange-100 text-orange-700'
                              }`}
                            >
                              {isCredit ? (
                                <ArrowUpRight size={13} />
                              ) : (
                                <ArrowDownRight size={13} />
                              )}
                              {isCredit ? 'Gagné' : 'Dépensé'}
                            </span>
                          </td>
                          <td
                            className={`px-5 py-4 text-sm font-semibold ${
                              isCredit ? 'text-green-600' : 'text-orange-600'
                            }`}
                          >
                            {isCredit ? '+' : '-'}
                            {formatNumber(transaction.montant)} pts
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-700">
                            {formatDateTime(transaction.date_transaction)}
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-600">
                            {transaction.raison || 'Transaction'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {txTotalPages > 1 && (
                <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-gray-100">
                  <button
                    type="button"
                    disabled={txPage <= 1 || txLoading}
                    onClick={() => loadTransactions(txPage - 1, txType)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={15} />
                    Précédent
                  </button>
                  <span className="text-xs text-gray-500">
                    Page {txPage} sur {txTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={txPage >= txTotalPages || txLoading}
                    onClick={() => loadTransactions(txPage + 1, txType)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Suivant
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}
            </>
          )}
          </div>
        </div>
      )}

      {/* ONGLET DÉFIS & BADGES */}
      {activeTab === 'badges' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl card-shadow border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-1">
              <Target className="text-naatal-green" size={20} />
              <h2 className="text-lg font-semibold text-gray-900">Défis en cours</h2>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Suivez votre progression et débloquez des badges citoyens.
            </p>

            {challenges.length === 0 ? (
              <div className="rounded-lg bg-gray-50 border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
                Aucun défi actif pour le moment.
              </div>
            ) : (
              <div className="space-y-3">
                {challenges.map((challenge) => (
                  <div
                    key={challenge.id}
                    className="rounded-xl border border-gray-100 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-gray-900">{challenge.titre}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {challenge.type === 'individuel' ? 'Défi individuel' : 'Défi collectif'}
                          {challenge.quartier ? ` • ${challenge.quartier}` : ''}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-1 rounded-full text-xs font-medium ${
                          challenge.deja_obtenu || challenge.alreadyEarned
                            ? 'bg-green-100 text-green-700'
                            : challenge.eligible
                              ? 'bg-naatal-green-light text-naatal-green-dark'
                              : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {challenge.deja_obtenu || challenge.alreadyEarned
                          ? 'Badge obtenu'
                          : challenge.eligible
                            ? 'Objectif atteint'
                            : 'En cours'}
                      </span>
                    </div>
                    {challenge.description && (
                      <p className="text-xs text-gray-600 mt-2">{challenge.description}</p>
                    )}
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                        <span>
                          {formatNumber(challenge.progression)} / {formatNumber(challenge.objectif)}{' '}
                          {challenge.unite || 'interventions'}
                        </span>
                        <span className="font-semibold text-gray-800">
                          {Number(challenge.pourcentage || 0)}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            challenge.eligible || challenge.deja_obtenu
                              ? 'bg-naatal-green'
                              : 'bg-amber-400'
                          }`}
                          style={{ width: `${Math.min(100, Number(challenge.pourcentage) || 0)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl card-shadow border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-1">
                <Award className="text-naatal-green" size={20} />
                <h2 className="text-lg font-semibold text-gray-900">Mes badges</h2>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                {badges.length > 0
                  ? `${badges.length} badge(s) obtenu(s) grâce à vos actions.`
                  : 'Vos badges apparaîtront ici après validation de vos interventions.'}
              </p>

              {badges.length === 0 ? (
                <div className="rounded-lg bg-naatal-cream border border-dashed border-naatal-green-light p-6 text-center text-sm text-gray-500">
                  Aucun badge pour le moment.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {badges.map((badge) => (
                    <div
                      key={badge.id}
                      className="rounded-xl border border-naatal-green-light bg-naatal-green-light/50 p-4"
                    >
                      <div className="flex items-center gap-2">
                        <span className="inline-flex p-2 rounded-lg bg-white text-naatal-green">
                          <Award size={18} />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-naatal-green-dark truncate">
                            {badge.badge_nom}
                          </p>
                          <p className="text-xs text-gray-500">
                            Obtenu le {formatDate(badge.obtenue_le)}
                          </p>
                        </div>
                      </div>
                      {badge.badge_description && (
                        <p className="text-xs text-gray-600 mt-2">{badge.badge_description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl card-shadow border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-1">
                <Trophy className="text-amber-500" size={20} />
                <h2 className="text-lg font-semibold text-gray-900">Top citoyens</h2>
              </div>
              <p className="text-sm text-gray-600 mb-4">Les plus actifs du programme Green Rewards.</p>

              {ranking.length === 0 ? (
                <p className="text-sm text-gray-500">Classement disponible dès les premières validations.</p>
              ) : (
                <div className="space-y-2">
                  {ranking.map((entry, index) => {
                    const isMe = entry.email === user.email;
                    return (
                      <div
                        key={`${entry.email}-${index}`}
                        className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 ${
                          isMe ? 'bg-naatal-green-light' : 'bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              index === 0
                                ? 'bg-amber-400 text-white'
                                : index === 1
                                  ? 'bg-gray-300 text-gray-800'
                                  : index === 2
                                    ? 'bg-orange-300 text-white'
                                    : 'bg-white text-gray-600 border border-gray-200'
                            }`}
                          >
                            {index + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {entry.nom}
                              {isMe && (
                                <span className="ml-2 text-xs font-semibold text-naatal-green-dark">
                                  (vous)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatNumber(entry.interventions_validees)} intervention(s)
                            </p>
                          </div>
                        </div>
                        <p className="text-sm font-semibold text-naatal-green whitespace-nowrap">
                          {formatNumber(entry.total_gagne)} pts
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation de conversion */}
      <Modal
        open={confirmOpen}
        title="Confirmer la conversion"
        subtitle="Cette opération débitera immédiatement vos points."
        onClose={() => !busy && setConfirmOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              disabled={busy}
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-60"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleConfirmRedeem}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-naatal-green text-white rounded-lg text-sm font-semibold hover:bg-naatal-green-dark transition-colors disabled:opacity-60"
            >
              {busy ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  Conversion...
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  Confirmer
                </>
              )}
            </button>
          </>
        }
      >
        {selectedPartner && (
          <div className="space-y-3">
            <div className="rounded-lg bg-gray-50 p-4 text-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Partenaire</span>
                <span className="font-medium text-gray-900">{selectedPartner.nom}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Points débités</span>
                <span className="font-medium text-gray-900">{formatNumber(pointsValue)} pts</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Réduction obtenue</span>
                <span className="font-semibold text-naatal-green">
                  {formatFcfa(redemptionAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-gray-200 pt-2">
                <span className="text-gray-600">Solde restant</span>
                <span className="font-medium text-gray-900">
                  {formatNumber(Math.max(0, solde - pointsValue))} pts
                </span>
              </div>
            </div>
            <p className="text-xs text-gray-500">
              La réduction est immédiate et non remboursable. Présentez cette opération au
              partenaire pour en bénéficier.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default GreenRewards;
