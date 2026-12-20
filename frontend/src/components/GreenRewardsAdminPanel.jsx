import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Gift,
  Percent,
  QrCode,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Store
} from 'lucide-react';

const formatFcfa = (value) =>
  `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(
    Math.max(0, Number(value) || 0)
  )} FCFA`;

const formatNumber = (value) =>
  new Intl.NumberFormat('fr-FR').format(Math.max(0, Number(value) || 0));

const formatDateTime = (value) => {
  if (!value) return '—';
  const normalized =
    typeof value === 'string' && value.includes(' ') && !value.includes('T')
      ? value.replace(' ', 'T')
      : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const STATUS_LABELS = {
  en_attente: { label: 'En attente', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  utilise: { label: 'Utilisé', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  expire: { label: 'Expiré', className: 'bg-slate-100 text-slate-500 ring-slate-200' },
  annule: { label: 'Annulé', className: 'bg-red-50 text-red-700 ring-red-200' }
};

const GreenRewardsAdminPanel = () => {
  const [rewards, setRewards] = useState(null);
  const [form, setForm] = useState({
    arroser_arbre: '10',
    entretenir_arbre: '15',
    reboisement: '30',
    nettoyage_collectif: '20',
    plantation_arbre: '40',
    compost_sol: '20',
    protection_arbre: '15',
    signalement_alerte: '5',
    autre_action: '10',
    conversion_points_fcfa: '1',
    plafond_points_transaction: '0',
    pourcentage_max_reduction: '100'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [partners, setPartners] = useState([]);
  const [requests, setRequests] = useState([]);
  const [qrForm, setQrForm] = useState({
    partner_id: '',
    montant_fcfa: '10000',
    reference: '',
    expire_minutes: '30'
  });
  const [generating, setGenerating] = useState(false);
  const [qrFeedback, setQrFeedback] = useState(null);
  const [generated, setGenerated] = useState(null);
  const [copied, setCopied] = useState(false);

  const loadRequests = useCallback(async () => {
    try {
      const response = await axios.get('/api/payments/requests', { params: { limit: 8 } });
      setRequests(response.data?.data || []);
    } catch (error) {
      // L'historique des demandes est secondaire par rapport à la génération.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const results = await Promise.allSettled([
        axios.get('/api/admin/eco/rewards'),
        axios.get('/api/partners'),
        axios.get('/api/payments/requests', { params: { limit: 8 } })
      ]);

      if (cancelled) return;
      const [rewardsRes, partnersRes, requestsRes] = results;

      if (rewardsRes.status === 'fulfilled') {
        const data = rewardsRes.value.data?.data || null;
        setRewards(data);
        if (data) {
          setForm({
            arroser_arbre: String(data.arroser_arbre ?? 10),
            entretenir_arbre: String(data.entretenir_arbre ?? 15),
            reboisement: String(data.reboisement ?? 30),
            nettoyage_collectif: String(data.nettoyage_collectif ?? 20),
            plantation_arbre: String(data.plantation_arbre ?? 40),
            compost_sol: String(data.compost_sol ?? 20),
            protection_arbre: String(data.protection_arbre ?? 15),
            signalement_alerte: String(data.signalement_alerte ?? 5),
            autre_action: String(data.autre_action ?? 10),
            conversion_points_fcfa: String(data.conversion_points_fcfa ?? 1),
            plafond_points_transaction: String(data.plafond_points_transaction ?? 0),
            pourcentage_max_reduction: String(data.pourcentage_max_reduction ?? 100)
          });
        }
      } else {
        setFeedback({
          type: 'error',
          text: rewardsRes.reason?.response?.data?.message || 'Impossible de charger le barème Green Rewards.'
        });
      }

      if (partnersRes.status === 'fulfilled') {
        const list = partnersRes.value.data?.data || [];
        setPartners(list);
        setQrForm((previous) => ({
          ...previous,
          partner_id: previous.partner_id || list[0]?.id || ''
        }));
      }
      if (requestsRes.status === 'fulfilled') {
        setRequests(requestsRes.value.data?.data || []);
      }
      setLoading(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleSaveRewards = async (event) => {
    event.preventDefault();
    setFeedback(null);

    const payload = {
      arroser_arbre: Number(form.arroser_arbre),
      entretenir_arbre: Number(form.entretenir_arbre),
      reboisement: Number(form.reboisement),
      nettoyage_collectif: Number(form.nettoyage_collectif),
      plantation_arbre: Number(form.plantation_arbre),
      compost_sol: Number(form.compost_sol),
      protection_arbre: Number(form.protection_arbre),
      signalement_alerte: Number(form.signalement_alerte),
      autre_action: Number(form.autre_action),
      conversion_points_fcfa: Number(form.conversion_points_fcfa),
      plafond_points_transaction: Number(form.plafond_points_transaction),
      pourcentage_max_reduction: Number(form.pourcentage_max_reduction)
    };

    if (Object.values(payload).some((value) => !Number.isFinite(value))) {
      setFeedback({ type: 'error', text: 'Toutes les valeurs doivent être des nombres valides.' });
      return;
    }
    if (payload.conversion_points_fcfa <= 0) {
      setFeedback({ type: 'error', text: 'Le taux de conversion doit être supérieur à 0.' });
      return;
    }
    if (payload.plafond_points_transaction < 0) {
      setFeedback({ type: 'error', text: 'Le plafond de points ne peut pas être négatif.' });
      return;
    }
    if (payload.pourcentage_max_reduction < 1 || payload.pourcentage_max_reduction > 100) {
      setFeedback({ type: 'error', text: 'Le pourcentage maximal doit être compris entre 1 et 100.' });
      return;
    }

    setSaving(true);
    try {
      const response = await axios.put('/api/admin/eco/rewards', payload);
      const data = response.data?.data || null;
      if (data) {
        setRewards(data);
        setForm({
          arroser_arbre: String(data.arroser_arbre ?? ''),
          entretenir_arbre: String(data.entretenir_arbre ?? ''),
          reboisement: String(data.reboisement ?? ''),
          nettoyage_collectif: String(data.nettoyage_collectif ?? ''),
          plantation_arbre: String(data.plantation_arbre ?? ''),
          compost_sol: String(data.compost_sol ?? ''),
          protection_arbre: String(data.protection_arbre ?? ''),
          signalement_alerte: String(data.signalement_alerte ?? ''),
          autre_action: String(data.autre_action ?? ''),
          conversion_points_fcfa: String(data.conversion_points_fcfa ?? ''),
          plafond_points_transaction: String(data.plafond_points_transaction ?? 0),
          pourcentage_max_reduction: String(data.pourcentage_max_reduction ?? 100)
        });
      }
      setFeedback({
        type: 'success',
        text: response.data?.message || 'Barème et limites mis à jour avec succès.'
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error.response?.data?.message || 'Impossible de mettre à jour la configuration Green Rewards.'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateQr = async (event) => {
    event.preventDefault();
    setQrFeedback(null);
    setCopied(false);

    if (!qrForm.partner_id) {
      setQrFeedback({ type: 'error', text: 'Sélectionnez un commerçant partenaire.' });
      return;
    }
    const amount = Number(qrForm.montant_fcfa);
    if (!Number.isFinite(amount) || amount <= 0) {
      setQrFeedback({ type: 'error', text: "Le montant de l'achat doit être supérieur à 0." });
      return;
    }

    setGenerating(true);
    try {
      const response = await axios.post('/api/payments/requests', {
        partner_id: qrForm.partner_id,
        montant_fcfa: amount,
        reference: qrForm.reference.trim() || undefined,
        expire_minutes: Number(qrForm.expire_minutes)
      });
      const data = response.data?.data || null;
      setGenerated(data);
      setQrFeedback({
        type: 'success',
        text: 'QR code de paiement généré. Présentez-le au client pour le scan.'
      });
      setQrForm((previous) => ({ ...previous, reference: '' }));
      await loadRequests();
    } catch (error) {
      setQrFeedback({
        type: 'error',
        text: error.response?.data?.message || 'Impossible de générer le QR code de paiement.'
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyPayload = async () => {
    if (!generated?.qr_payload) return;
    try {
      await navigator.clipboard.writeText(generated.qr_payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      // Presse-papiers indisponible.
    }
  };

  const displayRequest = (request) => {
    if (!request?.qr_payload) return;
    setGenerated(request);
    setCopied(false);
    setQrFeedback({
      type: 'success',
      text: 'QR code affiché. Il reste valable jusqu’à son expiration.'
    });
  };

  const quickAmounts = [1000, 2000, 5000, 10000];

  return (
    <div className="space-y-6 lg:col-span-2">
      {/* Configuration du barème et des limites */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-naatal-green-light text-naatal-green-dark">
              <Gift size={21} />
            </span>
            <div>
              <p className="section-eyebrow">Administration Green Rewards</p>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Barème, taux et limites d’utilisation
              </h2>
              <p className="text-xs text-slate-500">
                Ces valeurs sont appliquées côté serveur à chaque calcul de réduction.
              </p>
            </div>
          </div>
          {rewards?.updated_at && (
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200 sm:self-auto">
              <Clock size={12} />
              Mis à jour le {formatDateTime(rewards.updated_at)}
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw size={22} className="animate-spin text-naatal-green" />
          </div>
        ) : (
          <form onSubmit={handleSaveRewards} className="space-y-5 p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { key: 'arroser_arbre', label: 'Arrosage', suffix: 'pts' },
                { key: 'entretenir_arbre', label: 'Entretien', suffix: 'pts' },
                { key: 'reboisement', label: 'Reboisement', suffix: 'pts' },
                { key: 'nettoyage_collectif', label: 'Nettoyage collectif', suffix: 'pts' },
                { key: 'plantation_arbre', label: 'Plantation', suffix: 'pts' },
                { key: 'compost_sol', label: 'Compost / sol', suffix: 'pts' },
                { key: 'protection_arbre', label: 'Protection', suffix: 'pts' },
                { key: 'signalement_alerte', label: 'Signalement', suffix: 'pts' },
                { key: 'autre_action', label: 'Autre action', suffix: 'pts' }
              ].map((field) => (
                <div key={field.key} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5">
                  <label htmlFor={`reward-${field.key}`} className="label-field">
                    {field.label}
                  </label>
                  <div className="relative">
                    <input
                      id={`reward-${field.key}`}
                      type="number"
                      min="0"
                      max="100000"
                      step="1"
                      required
                      value={form[field.key]}
                      onChange={(event) => handleChange(field.key, event.target.value)}
                      className="input-field pr-10 font-semibold"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">
                      {field.suffix}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
                <label htmlFor="reward-rate" className="label-field">
                  Taux de conversion
                </label>
                <div className="relative">
                  <input
                    id="reward-rate"
                    type="number"
                    min="0.01"
                    max="100000"
                    step="0.01"
                    required
                    value={form.conversion_points_fcfa}
                    onChange={(event) => handleChange('conversion_points_fcfa', event.target.value)}
                    className="input-field pr-24 font-semibold"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-500">
                    FCFA / point
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  1 point = {form.conversion_points_fcfa || 0} FCFA de réduction.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
                <label htmlFor="reward-cap" className="label-field">
                  Plafond par transaction
                </label>
                <div className="relative">
                  <input
                    id="reward-cap"
                    type="number"
                    min="0"
                    max="10000000"
                    step="1"
                    required
                    value={form.plafond_points_transaction}
                    onChange={(event) =>
                      handleChange('plafond_points_transaction', event.target.value)
                    }
                    className="input-field pr-10 font-semibold"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">
                    pts
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  0 = aucun plafond. Limite le nombre de points utilisés par paiement.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
                <label htmlFor="reward-percent" className="label-field">
                  Réduction maximale
                </label>
                <div className="relative">
                  <input
                    id="reward-percent"
                    type="number"
                    min="1"
                    max="100"
                    step="0.01"
                    required
                    value={form.pourcentage_max_reduction}
                    onChange={(event) =>
                      handleChange('pourcentage_max_reduction', event.target.value)
                    }
                    className="input-field pr-8 font-semibold"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">
                    %
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  Part maximale du montant de l’achat couverte par les points.
                </p>
              </div>
            </div>

            {feedback && (
              <div
                className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-sm ${
                  feedback.type === 'error'
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
                role="status"
              >
                {feedback.type === 'error' ? (
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                ) : (
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
                <ShieldCheck size={14} className="mt-0.5 shrink-0 text-naatal-green" />
                Les modifications sont immédiates et s’appliquent aux prochains scans et paiements.
              </p>
              <button type="submit" disabled={saving} className="btn-primary shrink-0">
                {saving ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                {saving ? 'Enregistrement...' : 'Enregistrer la configuration'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Générateur de QR commerçant */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card">
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-naatal-green to-naatal-green-dark text-white shadow-[0_12px_24px_-12px_rgba(14,138,95,0.8)]">
              <QrCode size={21} />
            </span>
            <div>
              <p className="section-eyebrow">Paiement marchand</p>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Générer un QR code de paiement commerçant
              </h2>
              <p className="text-xs text-slate-500">
                Le QR contient le commerçant, le montant de l’achat et une référence unique à usage unique.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-5">
            <form onSubmit={handleGenerateQr} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="qr-partner" className="label-field">
                    Commerçant partenaire
                  </label>
                  <select
                    id="qr-partner"
                    value={qrForm.partner_id}
                    onChange={(event) =>
                      setQrForm((previous) => ({ ...previous, partner_id: event.target.value }))
                    }
                    className="input-field"
                    required
                  >
                    {partners.length === 0 && <option value="">Aucun partenaire actif</option>}
                    {partners.map((partner) => (
                      <option key={partner.id} value={partner.id}>
                        {partner.nom}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="qr-expire" className="label-field">
                    Validité du QR code
                  </label>
                  <select
                    id="qr-expire"
                    value={qrForm.expire_minutes}
                    onChange={(event) =>
                      setQrForm((previous) => ({ ...previous, expire_minutes: event.target.value }))
                    }
                    className="input-field"
                  >
                    <option value="5">5 minutes</option>
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="60">1 heure</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="qr-amount" className="label-field">
                    Montant de l’achat
                  </label>
                  <div className="relative">
                    <input
                      id="qr-amount"
                      type="number"
                      min="1"
                      max="100000000"
                      step="1"
                      required
                      value={qrForm.montant_fcfa}
                      onChange={(event) =>
                        setQrForm((previous) => ({ ...previous, montant_fcfa: event.target.value }))
                      }
                      className="input-field pr-16 font-semibold"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">
                      FCFA
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {quickAmounts.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() =>
                          setQrForm((previous) => ({
                            ...previous,
                            montant_fcfa: String(amount)
                          }))
                        }
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          Number(qrForm.montant_fcfa) === amount
                            ? 'border-naatal-green bg-naatal-green-light text-naatal-green-dark'
                            : 'border-slate-200 text-slate-600 hover:border-naatal-green/50'
                        }`}
                      >
                        {formatNumber(amount)} FCFA
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="qr-reference" className="label-field">
                    Référence de paiement{' '}
                    <span className="font-normal normal-case tracking-normal text-slate-400">
                      (facultatif)
                    </span>
                  </label>
                  <input
                    id="qr-reference"
                    type="text"
                    maxLength={80}
                    pattern="[A-Za-z0-9_-]{3,80}"
                    value={qrForm.reference}
                    onChange={(event) =>
                      setQrForm((previous) => ({ ...previous, reference: event.target.value }))
                    }
                    placeholder="Ex. VENTE-2026-001"
                    className="input-field font-mono text-xs"
                  />
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                    Laissez vide pour générer automatiquement une référence unique. Lettres, chiffres, tirets et underscores.
                  </p>
                </div>
              </div>

              {qrFeedback && (
                <div
                  className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-sm ${
                    qrFeedback.type === 'error'
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
                  role="status"
                >
                  {qrFeedback.type === 'error' ? (
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  ) : (
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                  )}
                  <span>{qrFeedback.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={generating || partners.length === 0}
                className="btn-primary w-full sm:w-auto"
              >
                {generating ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <QrCode size={16} />
                )}
                {generating ? 'Génération...' : 'Générer le QR code de paiement'}
              </button>
            </form>

            {/* Dernières demandes */}
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Dernières demandes de paiement
                </h3>
                <button
                  type="button"
                  onClick={loadRequests}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-naatal-green hover:text-naatal-green-dark"
                >
                  <RefreshCw size={13} />
                  Actualiser
                </button>
              </div>
              {requests.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-4 text-center text-xs text-slate-500">
                  Aucune demande de paiement générée pour le moment.
                </p>
              ) : (
                <div className="space-y-2">
                  {requests.map((request) => {
                    const status = STATUS_LABELS[request.statut] || STATUS_LABELS.expire;
                    const canDisplay = request.statut === 'en_attente' && request.qr_payload;
                    return (
                      <div
                        key={request.id}
                        className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {request.partner_nom || 'Commerçant'}
                            </p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${status.className}`}
                            >
                              {status.label}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatFcfa(request.montant_fcfa)} ·{' '}
                            <span className="font-mono">{request.reference}</span> ·{' '}
                            {formatDateTime(request.created_at)}
                          </p>
                        </div>
                        {canDisplay && (
                          <button
                            type="button"
                            onClick={() => displayRequest(request)}
                            className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
                          >
                            <QrCode size={14} />
                            Afficher le QR
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Aperçu du QR */}
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-gradient-to-b from-slate-50 to-white p-5 text-center shadow-inner">
            {generated?.qr_payload ? (
              <>
                <div className="flex items-center gap-2 rounded-full bg-naatal-green-light px-3 py-1 text-[11px] font-bold text-naatal-green-dark">
                  <Sparkles size={12} />
                  QR de paiement prêt
                </div>
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-card">
                  <QRCodeSVG
                    value={generated.qr_payload}
                    size={210}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#0B3B2E"
                    includeMargin={false}
                  />
                </div>
                <p className="mt-4 font-display text-lg font-extrabold text-slate-900">
                  {formatFcfa(generated.montant_fcfa)}
                </p>
                <p className="mt-0.5 flex items-center justify-center gap-1.5 text-sm font-semibold text-slate-700">
                  <Store size={14} className="text-naatal-green" />
                  {generated.partner_nom || 'Commerçant'}
                </p>
                <p className="mt-1 break-all font-mono text-[11px] font-semibold text-slate-500">
                  {generated.reference}
                </p>
                <button
                  type="button"
                  onClick={handleCopyPayload}
                  className="btn-secondary mt-4 w-full px-3 py-2 text-xs"
                >
                  {copied ? (
                    <>
                      <Check size={14} className="text-emerald-600" />
                      Code copié
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      Copier le code du QR
                    </>
                  )}
                </button>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                  Le client scanne ce QR depuis « Payer avec mes points ». Chaque QR est valable
                  une seule fois et expire automatiquement.
                </p>
              </>
            ) : (
              <div className="py-8">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-naatal-green shadow-soft ring-1 ring-slate-100">
                  <QrCode size={28} />
                </span>
                <p className="mt-4 font-display text-sm font-bold text-slate-900">
                  Aucun QR affiché
                </p>
                <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-slate-500">
                  Renseignez le commerçant et le montant de l’achat pour générer un QR de paiement
                  sécurisé.
                </p>
                <div className="mt-4 flex items-center justify-center gap-2 text-[11px] font-medium text-slate-400">
                  <Coins size={13} />
                  <Percent size={13} />
                  <span>Calcul automatique des points</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default GreenRewardsAdminPanel;
