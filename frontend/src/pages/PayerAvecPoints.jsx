import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  CreditCard,
  FileImage,
  Gift,
  Info,
  Leaf,
  Lock,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Upload
} from 'lucide-react';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useDataSync } from '../context/DataSyncContext';

const SCANNER_ELEMENT_ID = 'payment-qr-reader';
const FILE_SCANNER_ELEMENT_ID = 'payment-qr-file-reader';

const SCAN_CONFIG = {
  fps: 10,
  qrbox: (viewfinderWidth, viewfinderHeight) => {
    const edge = Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.72);
    const size = Math.max(170, edge);
    return { width: size, height: size };
  },
  aspectRatio: 1
};

const STEPS = [
  { id: 'scan', label: 'Scanner' },
  { id: 'summary', label: 'Vérifier' },
  { id: 'success', label: 'Payer' }
];

const PARTNER_TYPE_LABELS = {
  transport: 'Transport',
  boutique: 'Boutique',
  restaurant: 'Restaurant',
  commerce: 'Commerce',
  service: 'Service'
};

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

const formatNumber = (value) =>
  new Intl.NumberFormat('fr-FR').format(Math.max(0, Math.round(Number(value) || 0)));

const formatFcfa = (value) =>
  `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(
    Math.max(0, Number(value) || 0)
  )} FCFA`;

const formatDateTime = (value) => {
  const date = parseDateValue(value);
  if (!date) return '—';
  return `${date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })} à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
};

const getCameraErrorMessage = (error) => {
  const name = error?.name || '';
  const message = error?.message || String(error || '');
  const isPermissionDenied =
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    message.includes('NotAllowedError') ||
    message.includes('Permission');

  if (isPermissionDenied) {
    return "Accès à la caméra refusé. Autorisez la caméra dans les réglages du navigateur, puis réessayez. Vous pouvez aussi importer une image ou saisir le code manuellement.";
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || message.includes('NotFoundError')) {
    return "Aucune caméra détectée sur cet appareil. Importez une image du QR code ou saisissez le code manuellement.";
  }
  if (name === 'NotReadableError' || message.includes('NotReadableError') || message.includes('TrackStartError')) {
    return "La caméra est déjà utilisée par une autre application. Fermez-la puis réessayez.";
  }
  if (name === 'OverconstrainedError' || message.includes('OverconstrainedError')) {
    return "La caméra demandée n'est pas disponible sur cet appareil. Réessayez ou utilisez la saisie manuelle.";
  }
  return "Impossible de démarrer la caméra. Vérifiez les autorisations ou utilisez l'import d'image / la saisie manuelle.";
};

const Stepper = ({ step }) => {
  const activeIndex = step === 'scan' ? 0 : step === 'summary' ? 1 : 2;
  return (
    <div className="flex items-center gap-1.5 sm:gap-3">
      {STEPS.map((item, index) => {
        const done = index < activeIndex;
        const active = index === activeIndex;
        return (
          <React.Fragment key={item.id}>
            <div className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
                  done
                    ? 'bg-naatal-green text-white'
                    : active
                      ? 'bg-naatal-green-dark text-white shadow-[0_0_0_4px_rgba(14,138,95,0.12)]'
                      : 'bg-slate-100 text-slate-400'
                }`}
              >
                {done ? <Check size={14} strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={`hidden text-xs font-semibold sm:inline ${
                  active ? 'text-naatal-green-dark' : done ? 'text-naatal-green' : 'text-slate-400'
                }`}
              >
                {item.label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <span
                className={`h-0.5 w-6 rounded-full sm:w-10 ${
                  index < activeIndex ? 'bg-naatal-green' : 'bg-slate-200'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const InfoLine = ({ label, value, strong = false, accent = false }) => (
  <div className="flex items-center justify-between gap-4 py-2.5">
    <span className="text-sm text-slate-500">{label}</span>
    <span
      className={`text-right text-sm ${
        strong ? 'font-display text-base font-bold' : 'font-semibold'
      } ${accent ? 'text-naatal-green' : 'text-slate-900'}`}
    >
      {value}
    </span>
  </div>
);

const PayerAvecPoints = () => {
  const { user } = useAuth();
  const { notifyChange } = useDataSync();

  const [step, setStep] = useState('scan');
  const [wallet, setWallet] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [quote, setQuote] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [copied, setCopied] = useState(false);

  const scannerRef = useRef(null);
  const scanningRef = useRef(false);
  const processingRef = useRef(false);
  const startingRef = useRef(false);
  const mountedRef = useRef(true);
  const fileInputRef = useRef(null);

  const insecureContext =
    typeof window !== 'undefined' &&
    !window.isSecureContext &&
    !['localhost', '127.0.0.1'].includes(window.location.hostname);

  const loadWallet = useCallback(async () => {
    try {
      const response = await axios.get('/api/eco-wallets');
      setWallet(response.data?.data?.wallet || null);
    } catch (error) {
      // Le solde sera de toute façon recalculé côté serveur lors du scan.
    }
  }, []);

  const stopScanner = useCallback(async () => {
    scanningRef.current = false;
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setScanning(false);
    if (!scanner) return;
    try {
      if (scanner.isScanning) await scanner.stop();
    } catch (error) {
      // La caméra est peut-être déjà arrêtée.
    }
    try {
      scanner.clear();
    } catch (error) {
      // Rien à nettoyer.
    }
  }, []);

  const lookupQr = useCallback(async (rawCode) => {
    const code = String(rawCode || '').trim();
    if (!code) {
      setPreviewError("Aucun QR code n'a été détecté. Réessayez le scan.");
      return;
    }

    setLoadingPreview(true);
    setPreviewError(null);
    try {
      const response = await axios.post('/api/payments/scan', { qr_code: code });
      const data = response.data?.data;
      if (!data || data.type === 'partenaire' || !data.request) {
        setPreviewError(
          data?.message ||
            "Ce QR code identifie un commerçant mais ne contient pas de montant d'achat. Demandez le QR de paiement généré pour cette transaction."
        );
        setShowManual(true);
        return;
      }
      setQuote(data);
      setConfirmError(null);
      setStep('summary');
      if (typeof document !== 'undefined') {
        document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (error) {
      setPreviewError(
        error.response?.data?.message ||
          "Impossible de valider ce QR code. Vérifiez qu'il s'agit bien du QR de paiement du commerçant."
      );
      setShowManual(true);
    } finally {
      setLoadingPreview(false);
    }
  }, []);

  const handleDecoded = useCallback(
    async (decodedText) => {
      if (processingRef.current) return;
      processingRef.current = true;
      try {
        await stopScanner();
        await lookupQr(decodedText);
      } finally {
        processingRef.current = false;
      }
    },
    [lookupQr, stopScanner]
  );

  const startScanner = useCallback(async () => {
    if (startingRef.current || scanningRef.current) return;
    setCameraError(null);
    setPreviewError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraError(
        "La caméra n'est pas disponible sur cet appareil (HTTPS ou localhost requis). Utilisez l'import d'image ou la saisie manuelle."
      );
      setShowManual(true);
      return;
    }

    startingRef.current = true;
    setStarting(true);
    // Laisse le conteneur vidéo se monter avant l'initialisation du scanner.
    await new Promise((resolve) => setTimeout(resolve, 80));

    try {
      if (!mountedRef.current) return;
      const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID, { verbose: false });
      scannerRef.current = scanner;
      scanningRef.current = true;
      await scanner.start(
        { facingMode: 'environment' },
        SCAN_CONFIG,
        (decodedText) => {
          if (!scanningRef.current) return;
          handleDecoded(decodedText);
        },
        () => {
          // Les échecs de lecture image par image sont normaux.
        }
      );
      if (!mountedRef.current) {
        await stopScanner();
        return;
      }
      setScanning(true);
    } catch (error) {
      scanningRef.current = false;
      scannerRef.current = null;
      setScanning(false);
      setCameraError(getCameraErrorMessage(error));
      setShowManual(true);
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  }, [handleDecoded, stopScanner]);

  useEffect(() => {
    mountedRef.current = true;
    if (user) loadWallet();
    const timer = setTimeout(() => {
      if (mountedRef.current) startScanner();
    }, 180);
    return () => {
      mountedRef.current = false;
      clearTimeout(timer);
      stopScanner();
    };
  }, [user, loadWallet, startScanner, stopScanner]);

  const resetToScan = useCallback(async () => {
    await stopScanner();
    setStep('scan');
    setQuote(null);
    setReceipt(null);
    setConfirmOpen(false);
    setConfirmError(null);
    setPreviewError(null);
    setCameraError(null);
    setManualCode('');
    setShowManual(false);
    setCopied(false);
    loadWallet();
    setTimeout(() => {
      if (mountedRef.current) startScanner();
    }, 180);
  }, [loadWallet, startScanner, stopScanner]);

  const handleManualSubmit = async (event) => {
    event.preventDefault();
    if (!manualCode.trim()) {
      setPreviewError('Collez le code du QR code commerçant pour continuer.');
      return;
    }
    await stopScanner();
    await lookupQr(manualCode);
  };

  const handleFileSelected = async (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;

    setPreviewError(null);
    await stopScanner();
    setFileLoading(true);
    try {
      const scanner = new Html5Qrcode(FILE_SCANNER_ELEMENT_ID, { verbose: false });
      try {
        const decodedText = await scanner.scanFile(file, false);
        await lookupQr(decodedText);
      } finally {
        try {
          scanner.clear();
        } catch (error) {
          // Rien à nettoyer.
        }
      }
    } catch (error) {
      setPreviewError(
        "Aucun QR code n'a pu être lu dans cette image. Utilisez une photo plus nette ou saisissez le code manuellement."
      );
      setShowManual(true);
    } finally {
      setFileLoading(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!quote || confirming || !quote.peut_payer) return;
    setConfirming(true);
    setConfirmError(null);
    try {
      const response = await axios.post('/api/payments/confirm', {
        qr_code: quote.qr_code,
        request_id: quote.request?.id
      });
      const payment = response.data?.data;
      const finalReceipt = {
        ...payment,
        partner_name: payment?.partner_name || quote.partner?.nom || 'Commerçant',
        partner_type: payment?.partner_type || quote.partner?.type || null,
        partner_adresse: payment?.partner_adresse || quote.partner?.adresse || null,
        solde_apres:
          payment?.solde_apres ?? response.data?.solde_restant ?? quote.points_apres ?? 0
      };
      setReceipt(finalReceipt);
      setWallet((previous) =>
        previous
          ? { ...previous, solde_points: Number(finalReceipt.solde_apres) || 0 }
          : previous
      );
      setConfirmOpen(false);
      setStep('success');
      notifyChange();
      if (typeof document !== 'undefined') {
        document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (error) {
      setConfirmError(
        error.response?.data?.message ||
          "Le paiement n'a pas pu être validé. Vérifiez le QR code puis réessayez."
      );
    } finally {
      setConfirming(false);
    }
  };

  const handleCopyReference = async (reference) => {
    if (!reference) return;
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      // Le presse-papiers peut être indisponible sur certains navigateurs.
    }
  };

  const displayedBalance =
    receipt?.solde_apres ??
    quote?.solde_disponible ??
    wallet?.solde_points ??
    0;

  const partnerTypeLabel = (type) => PARTNER_TYPE_LABELS[type] || 'Commerçant';

  return (
    <div className="space-y-6">
      {/* En-tête de page */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <Link
            to="/green-rewards"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-naatal-green-dark"
          >
            <ArrowLeft size={15} />
            Retour à Green Rewards
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Payer avec mes points
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-naatal-green-light px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-naatal-green-dark">
              <Sparkles size={12} />
              Paiement QR
            </span>
          </div>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
            Scannez le QR code présenté par le commerçant, vérifiez la réduction calculée
            automatiquement, puis confirmez le paiement en toute sécurité.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start">
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white/90 px-4 py-3 shadow-soft">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-naatal-green-light text-naatal-green-dark">
              <Coins size={20} />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                Solde disponible
              </p>
              <p className="font-display text-lg font-extrabold leading-tight text-naatal-green-dark">
                {formatNumber(displayedBalance)}{' '}
                <span className="text-xs font-semibold text-slate-500">points</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white/70 px-4 py-3 shadow-soft backdrop-blur-sm sm:px-5">
        <Stepper step={step} />
        <span className="hidden items-center gap-1.5 text-[11px] font-medium text-slate-500 sm:inline-flex">
          <ShieldCheck size={14} className="text-naatal-green" />
          Transaction sécurisée
        </span>
      </div>

      {/* ÉTAPE 1 — SCAN */}
      {step === 'scan' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="premium-card overflow-hidden p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-naatal-green to-naatal-green-dark text-white shadow-[0_12px_24px_-12px_rgba(14,138,95,0.8)]">
                  <QrCode size={21} />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Scanner le QR code commerçant
                  </h2>
                  <p className="text-xs text-slate-500">
                    Caméra, image ou saisie manuelle du code
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  scanning
                    ? 'bg-emerald-50 text-emerald-700'
                    : starting
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    scanning
                      ? 'animate-pulse bg-emerald-500'
                      : starting
                        ? 'animate-pulse bg-amber-500'
                        : 'bg-slate-400'
                  }`}
                />
                {scanning ? 'Caméra active' : starting ? 'Ouverture...' : 'En attente'}
              </span>
            </div>

            {/* Viseur caméra */}
            <div className="relative h-[320px] overflow-hidden rounded-[24px] bg-[#061A14] shadow-inner sm:h-[380px]">
              <div id={SCANNER_ELEMENT_ID} className="h-full w-full" />

              {scanning && (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/35" />
                  <div className="absolute inset-0 flex items-center justify-center p-6">
                    <div className="relative h-56 w-56 sm:h-64 sm:w-64">
                      <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-2xl border-l-4 border-t-4 border-emerald-300" />
                      <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl border-r-4 border-t-4 border-emerald-300" />
                      <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-4 border-l-4 border-emerald-300" />
                      <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-4 border-r-4 border-emerald-300" />
                      <span className="absolute inset-x-5 top-8 h-0.5 animate-scan-line rounded-full bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_18px_rgba(110,231,183,0.95)]" />
                    </div>
                  </div>
                  <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/45 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-sm">
                    Placez le QR code dans le cadre
                  </span>
                </div>
              )}

              {!scanning && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#061A14] via-[#0A2A21] to-[#071F19] p-6 text-center">
                  {starting || loadingPreview || fileLoading ? (
                    <>
                      <div className="relative mb-4 flex h-16 w-16 items-center justify-center">
                        <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald-400/20" />
                        <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-emerald-200 backdrop-blur-sm">
                          <RefreshCw size={26} className="animate-spin" />
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-white">
                        {starting
                          ? 'Autorisation et ouverture de la caméra...'
                          : fileLoading
                            ? "Lecture de l'image..."
                            : 'Validation du QR code...'}
                      </p>
                      <p className="mt-1 max-w-xs text-xs text-emerald-50/55">
                        {starting
                          ? 'Acceptez la demande d’accès à la caméra pour scanner le QR code.'
                          : 'Vérification de la signature et récupération du montant.'}
                      </p>
                    </>
                  ) : cameraError ? (
                    <>
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-400/10 text-red-300">
                        <CameraOff size={26} />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-white">Caméra indisponible</p>
                      <p className="mt-1 max-w-sm text-xs leading-relaxed text-emerald-50/60">
                        {cameraError}
                      </p>
                      <button
                        type="button"
                        onClick={startScanner}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-naatal-green-dark transition-transform hover:-translate-y-0.5"
                      >
                        <Camera size={15} />
                        Réessayer la caméra
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-emerald-200">
                        <ScanLine size={26} />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-white">Caméra en attente</p>
                      <p className="mt-1 max-w-xs text-xs text-emerald-50/55">
                        Activez la caméra pour scanner le QR code du commerçant.
                      </p>
                      <button
                        type="button"
                        onClick={startScanner}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-naatal-green-dark transition-transform hover:-translate-y-0.5"
                      >
                        <Camera size={15} />
                        Activer la caméra
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {insecureContext && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-600" />
                <p className="text-xs leading-relaxed text-amber-800">
                  L'accès à la caméra nécessite HTTPS ou localhost. En HTTP, utilisez l'import
                  d'image ou la saisie manuelle.
                </p>
              </div>
            )}

            {/* Actions scanner */}
            <div className="mt-4 flex flex-wrap gap-2">
              {scanning ? (
                <button type="button" onClick={stopScanner} className="btn-secondary">
                  <CameraOff size={16} />
                  Arrêter la caméra
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startScanner}
                  disabled={starting || loadingPreview || fileLoading}
                  className="btn-primary"
                >
                  <Camera size={16} />
                  {starting ? 'Ouverture...' : 'Activer la caméra'}
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={fileLoading || loadingPreview}
                className="btn-secondary"
              >
                <Upload size={16} />
                Importer une image
              </button>
              <button
                type="button"
                onClick={() => setShowManual((value) => !value)}
                className="btn-ghost"
              >
                <FileImage size={16} />
                {showManual ? 'Masquer la saisie' : 'Saisir le code'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelected}
              />
            </div>

            {/* Saisie manuelle */}
            {(showManual || cameraError) && (
              <form onSubmit={handleManualSubmit} className="mt-4 space-y-2">
                <label htmlFor="payment-manual-code" className="label-field">
                  Code du QR code commerçant
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="payment-manual-code"
                    type="text"
                    value={manualCode}
                    onChange={(event) => setManualCode(event.target.value)}
                    placeholder="Collez le code NAATAL-PAY:..."
                    className="input-field min-w-0 flex-1 font-mono text-xs"
                  />
                  <button
                    type="submit"
                    disabled={loadingPreview}
                    className="btn-primary shrink-0"
                  >
                    {loadingPreview ? (
                      <RefreshCw size={16} className="animate-spin" />
                    ) : (
                      <Search size={16} />
                    )}
                    Analyser
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Le code complet commence par <span className="font-mono">NAATAL-PAY:</span>.
                  Il est fourni avec le QR code généré pour le commerçant.
                </p>
              </form>
            )}

            {previewError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5">
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-red-800">Lecture impossible</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-red-700">{previewError}</p>
                </div>
              </div>
            )}

            {/* Élément masqué pour la lecture d'image */}
            <div id={FILE_SCANNER_ELEMENT_ID} className="hidden" />
          </section>

          {/* Colonne latérale : explications & sécurité */}
          <div className="space-y-5">
            <section className="premium-card p-5 sm:p-6">
              <p className="section-eyebrow">Parcours simple</p>
              <h2 className="mt-1.5 font-display text-lg font-bold text-slate-900">
                Comment payer en 3 étapes
              </h2>
              <div className="mt-4 space-y-4">
                {[
                  {
                    icon: ScanLine,
                    title: 'Scannez le QR code',
                    text: 'Le commerçant affiche un QR contenant son nom, le montant de l’achat et la référence.'
                  },
                  {
                    icon: Coins,
                    title: 'Vérifiez le calcul',
                    text: 'La réduction en points, le reste à payer et votre nouveau solde sont calculés automatiquement.'
                  },
                  {
                    icon: BadgeCheck,
                    title: 'Confirmez et recevez le reçu',
                    text: 'Vos points sont débités une seule fois et un reçu numérique est généré immédiatement.'
                  }
                ].map((item, index) => (
                  <div key={item.title} className="flex items-start gap-3">
                    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-naatal-green-light text-naatal-green-dark">
                      <item.icon size={18} />
                      <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-naatal-green text-[10px] font-bold text-white ring-2 ring-white">
                        {index + 1}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-naatal-green-dark via-[#0B4234] to-naatal-green p-5 text-white shadow-elevated sm:p-6">
              <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-emerald-300/15 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-8 h-40 w-40 rounded-full bg-amber-300/10 blur-2xl" />
              <div className="relative">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-emerald-100">
                  <ShieldCheck size={13} />
                  Sécurité Green Rewards
                </span>
                <h2 className="mt-3 font-display text-lg font-bold">
                  Un paiement fiable et transparent
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-emerald-50/80">
                  {[
                    'QR code signé électroniquement et valable une seule fois',
                    'Calcul de la réduction réalisé côté serveur',
                    'Confirmation explicite avant tout débit de points',
                    'Protection contre les doubles transactions',
                    'Reçu numérique détaillé et historique conservé'
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-300" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.07] px-3 py-2.5 text-[11px] text-emerald-50/75">
                  <Gift size={15} className="shrink-0 text-emerald-300" />
                  1 point = {formatNumber(quote?.taux_conversion ?? 1)} FCFA de réduction chez
                  nos commerçants partenaires.
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ÉTAPE 2 — RÉCAPITULATIF */}
      {step === 'summary' && quote && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-5">
            <section className="premium-card overflow-hidden">
              <div className="relative overflow-hidden bg-gradient-to-r from-naatal-green-dark via-[#0B4636] to-naatal-green p-5 text-white sm:p-6">
                <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-emerald-300/15 blur-2xl" />
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-emerald-200 ring-1 ring-white/15">
                      <Store size={23} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">
                        Commerçant
                      </p>
                      <h2 className="truncate font-display text-xl font-bold">
                        {quote.partner?.nom || 'Commerçant partenaire'}
                      </h2>
                      <p className="mt-0.5 text-xs text-emerald-50/70">
                        {partnerTypeLabel(quote.partner?.type)}
                        {quote.partner?.adresse ? ` • ${quote.partner.adresse}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 rounded-2xl border border-white/10 bg-white/[0.08] px-3.5 py-2.5 text-left sm:text-right">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                      Référence de paiement
                    </span>
                    <span className="font-mono text-xs font-bold text-white">
                      {quote.request?.reference}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Montant des marchandises
                  </p>
                  <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                    {formatFcfa(quote.montant_achat)}
                  </p>
                  {quote.request?.expire_le && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                      <Clock size={13} className="text-naatal-green" />
                      QR valable jusqu’au {formatDateTime(quote.request.expire_le)}
                    </p>
                  )}
                </div>

                <div className="mt-5 divide-y divide-slate-100">
                  <InfoLine
                    label="Solde disponible"
                    value={`${formatNumber(quote.solde_disponible)} points`}
                  />
                  <InfoLine
                    label="Taux de conversion"
                    value={`1 point = ${formatNumber(quote.taux_conversion)} FCFA`}
                  />
                  <InfoLine
                    label="Réduction obtenue grâce aux points"
                    value={`-${formatFcfa(quote.reduction_fcfa)}`}
                    accent
                    strong
                  />
                  <InfoLine
                    label="Points à débiter"
                    value={`${formatNumber(quote.points_utilisables)} points`}
                  />
                  <InfoLine
                    label="Reste à payer au commerçant"
                    value={formatFcfa(quote.reste_a_payer)}
                    strong
                  />
                  <InfoLine
                    label="Points après transaction"
                    value={`${formatNumber(quote.points_apres)} points`}
                  />
                </div>

                {quote.limites_atteintes?.length > 0 && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-3.5">
                    <Info size={17} className="mt-0.5 shrink-0 text-amber-600" />
                    <div className="text-xs leading-relaxed text-amber-800">
                      <p className="font-semibold">Limites d’utilisation appliquées</p>
                      <ul className="mt-1 space-y-0.5">
                        {quote.limites_atteintes.includes('plafond_points_transaction') && (
                          <li>
                            Plafond de {formatNumber(quote.plafond_points_transaction)} points par
                            transaction.
                          </li>
                        )}
                        {quote.limites_atteintes.includes('pourcentage_max_reduction') && (
                          <li>
                            Réduction limitée à {formatNumber(quote.pourcentage_max_reduction)} %
                            du montant de l’achat.
                          </li>
                        )}
                        {quote.limites_atteintes.includes('montant_achat') && (
                          <li>La réduction ne peut pas dépasser le montant de l’achat.</li>
                        )}
                      </ul>
                    </div>
                  </div>
                )}

                {!quote.peut_payer && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5">
                    <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-600" />
                    <div className="text-xs leading-relaxed text-red-700">
                      <p className="font-semibold">Paiement impossible avec vos points</p>
                      <p className="mt-0.5">
                        {quote.solde_disponible <= 0
                          ? "Votre solde de points est vide. Gagnez des points en déclarant une intervention sur un arbre."
                          : "Les limites d'utilisation ne permettent pas de réduction sur cet achat."}
                      </p>
                      {quote.solde_disponible <= 0 && (
                        <Link
                          to="/scan-arbre"
                          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-naatal-green-dark shadow-sm"
                        >
                          <Leaf size={13} />
                          Gagner des points
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </section>

            <button
              type="button"
              onClick={resetToScan}
              className="btn-secondary w-full sm:w-auto"
            >
              <RotateCcw size={16} />
              Scanner un autre QR code
            </button>
          </div>

          {/* Confirmation */}
          <aside className="space-y-5">
            <section className="premium-card p-5 sm:p-6 lg:sticky lg:top-24">
              <p className="section-eyebrow">Avant validation</p>
              <h2 className="mt-1.5 font-display text-xl font-bold text-slate-900">
                Récapitulatif du paiement
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Vérifiez les informations ci-dessous. Aucun point ne sera débité avant votre
                confirmation explicite.
              </p>

              <div className="mt-5 space-y-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">Commerçant</span>
                  <span className="text-right text-sm font-semibold text-slate-900">
                    {quote.partner?.nom}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">Montant de l’achat</span>
                  <span className="text-right text-sm font-semibold text-slate-900">
                    {formatFcfa(quote.montant_achat)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">Réduction en points</span>
                  <span className="text-right text-sm font-bold text-naatal-green">
                    -{formatFcfa(quote.reduction_fcfa)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 pt-3">
                  <span className="text-xs font-semibold text-slate-600">Reste à payer</span>
                  <span className="text-right font-display text-lg font-extrabold text-slate-900">
                    {formatFcfa(quote.reste_a_payer)}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-naatal-green-light/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-naatal-green-dark/70">
                    Points utilisés
                  </p>
                  <p className="mt-1 font-display text-lg font-extrabold text-naatal-green-dark">
                    {formatNumber(quote.points_utilisables)}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-100/80 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Solde après
                  </p>
                  <p className="mt-1 font-display text-lg font-extrabold text-slate-900">
                    {formatNumber(quote.points_apres)}{' '}
                    <span className="text-[11px] font-semibold text-slate-500">pts</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!quote.peut_payer || confirming}
                onClick={() => {
                  setConfirmError(null);
                  setConfirmOpen(true);
                }}
                className="btn-primary mt-5 w-full py-3 text-base"
              >
                <ShieldCheck size={18} />
                Confirmer le paiement
              </button>

              <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
                <Lock size={13} className="mt-0.5 shrink-0 text-naatal-green" />
                En confirmant, vous acceptez le débit immédiat de{' '}
                <strong className="font-semibold text-slate-700">
                  {formatNumber(quote.points_utilisables)} points
                </strong>{' '}
                de votre portefeuille Green Rewards.
              </p>
            </section>

            <section className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-white to-naatal-green-light/50 p-5 shadow-soft">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-naatal-green shadow-sm">
                  <CreditCard size={19} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Paiement en toute sérénité</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Votre QR code est vérifié et invalidé dès la confirmation. Le reçu numérique
                    sera disponible immédiatement et conservé dans votre historique.
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      )}

      {/* ÉTAPE 3 — SUCCÈS & REÇU */}
      {step === 'success' && receipt && (
        <div className="mx-auto max-w-3xl space-y-5">
          <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-naatal-green-dark via-[#0B4A38] to-naatal-green p-6 text-center text-white shadow-elevated sm:p-9">
            <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-emerald-300/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-12 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl" />

            {/* Confettis discrets */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {[
                { left: '12%', top: '18%', color: 'bg-emerald-300', delay: '0s', x: '-18px' },
                { left: '24%', top: '8%', color: 'bg-amber-300', delay: '0.15s', x: '14px' },
                { left: '78%', top: '14%', color: 'bg-teal-300', delay: '0.05s', x: '22px' },
                { left: '88%', top: '34%', color: 'bg-amber-200', delay: '0.25s', x: '-14px' },
                { left: '68%', top: '6%', color: 'bg-white/70', delay: '0.3s', x: '-20px' },
                { left: '38%', top: '4%', color: 'bg-emerald-200', delay: '0.2s', x: '10px' }
              ].map((dot, index) => (
                <span
                  key={index}
                  className={`absolute h-2 w-2 animate-confetti-fall rounded-sm ${dot.color}`}
                  style={{
                    left: dot.left,
                    top: dot.top,
                    animationDelay: dot.delay,
                    '--tw-translate-x': dot.x
                  }}
                />
              ))}
            </div>

            <div className="relative flex flex-col items-center">
              <div className="relative flex h-24 w-24 items-center justify-center">
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald-300/35" />
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald-300/20 [animation-delay:0.6s]" />
                <div className="relative flex h-20 w-20 animate-check-pop items-center justify-center rounded-full bg-white text-naatal-green shadow-2xl">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-10 w-10"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 12.5l4.2 4.2L19 7"
                      strokeDasharray="48"
                      className="animate-draw-check"
                    />
                  </svg>
                </div>
              </div>

              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-200">
                Paiement validé
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                {formatFcfa(receipt.reste_a_payer)}
              </h2>
              <p className="mt-1.5 text-sm text-emerald-50/80">
                Reste à payer chez {receipt.partner_name} ·{' '}
                {formatNumber(receipt.points_deboursees)} points utilisés
              </p>

              <div className="mt-6 grid w-full max-w-xl grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.09] px-3 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    Réduction obtenue
                  </p>
                  <p className="mt-1 font-display text-lg font-extrabold">
                    -{formatFcfa(receipt.reduction_fcfa)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.09] px-3 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    Points utilisés
                  </p>
                  <p className="mt-1 font-display text-lg font-extrabold">
                    {formatNumber(receipt.points_deboursees)} pts
                  </p>
                </div>
                <div className="col-span-2 rounded-2xl border border-white/10 bg-white/[0.09] px-3 py-3 backdrop-blur-sm sm:col-span-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    Nouveau solde
                  </p>
                  <p className="mt-1 font-display text-lg font-extrabold">
                    {formatNumber(receipt.solde_apres)} pts
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Reçu numérique */}
          <section className="print-receipt receipt-paper overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-card">
            <div className="px-5 pt-7 sm:px-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-naatal-green-light text-naatal-green-dark">
                    <Gift size={21} />
                  </span>
                  <div>
                    <p className="font-display text-lg font-extrabold text-slate-900">
                      Reçu numérique
                    </p>
                    <p className="text-xs text-slate-500">Green Rewards · NAATAL DAKAR</p>
                  </div>
                </div>
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 size={14} />
                  Payé
                </span>
              </div>

              <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Commerçant
                  </p>
                  <p className="mt-0.5 font-display text-base font-bold text-slate-900">
                    {receipt.partner_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {partnerTypeLabel(receipt.partner_type)}
                    {receipt.partner_adresse ? ` • ${receipt.partner_adresse}` : ''}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Date de la transaction
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {formatDateTime(receipt.date_transaction)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mx-5 mt-5 border-t border-dashed border-slate-200 sm:mx-8" />

            <div className="px-5 py-5 sm:px-8">
              <div className="divide-y divide-slate-100">
                <InfoLine
                  label="Montant des marchandises"
                  value={formatFcfa(receipt.montant_achat)}
                />
                <InfoLine
                  label="Réduction Green Rewards"
                  value={`-${formatFcfa(receipt.reduction_fcfa)}`}
                  accent
                />
                <InfoLine
                  label="Points utilisés"
                  value={`${formatNumber(receipt.points_deboursees)} points`}
                />
                <InfoLine
                  label="Taux de conversion appliqué"
                  value={`1 point = ${formatNumber(receipt.taux_conversion)} FCFA`}
                />
                <InfoLine
                  label="Reste à payer au commerçant"
                  value={formatFcfa(receipt.reste_a_payer)}
                  strong
                />
              </div>

              <div className="mt-4 flex flex-col gap-2 rounded-2xl bg-gradient-to-r from-naatal-green-light to-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-naatal-green-dark/70">
                    Solde de points après transaction
                  </p>
                  <p className="mt-0.5 font-display text-xl font-extrabold text-naatal-green-dark">
                    {formatNumber(receipt.solde_apres)} points
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-naatal-green-dark shadow-sm sm:self-center">
                  <Coins size={13} />
                  Solde mis à jour instantanément
                </span>
              </div>

              <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Référence de transaction
                  </p>
                  <p className="mt-0.5 break-all font-mono text-xs font-bold text-slate-800">
                    {receipt.reference_paiement || receipt.id}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    ID interne : {receipt.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyReference(receipt.reference_paiement || receipt.id)}
                  className="btn-secondary no-print shrink-0 px-3 py-2 text-xs"
                >
                  {copied ? (
                    <>
                      <Check size={14} className="text-emerald-600" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      Copier
                    </>
                  )}
                </button>
              </div>

              <p className="mt-4 flex items-start justify-center gap-1.5 text-center text-[10px] leading-relaxed text-slate-400">
                <Lock size={11} className="mt-0.5 shrink-0" />
                Transaction sécurisée et vérifiée côté serveur · QR code à usage unique ·
                Conservez ce reçu en cas de besoin.
              </p>
            </div>
          </section>

          {/* Actions post-paiement */}
          <div className="no-print flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={resetToScan}
              className="btn-primary"
            >
              <RotateCcw size={16} />
              Nouveau paiement
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary"
            >
              <Printer size={16} />
              Imprimer le reçu
            </button>
            <Link to="/green-rewards" className="btn-secondary">
              <Gift size={16} />
              Retour à Green Rewards
              <ChevronRight size={15} />
            </Link>
          </div>
        </div>
      )}

      {/* Modale de confirmation explicite */}
      <Modal
        open={confirmOpen}
        title="Confirmer le paiement"
        subtitle="Vérifiez une dernière fois avant le débit de vos points."
        onClose={() => !confirming && setConfirmOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              disabled={confirming}
              className="btn-secondary"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleConfirmPayment}
              disabled={confirming || !quote?.peut_payer}
              className="btn-primary"
            >
              {confirming ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  Paiement en cours...
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  Confirmer et payer
                </>
              )}
            </button>
          </>
        }
      >
        {quote && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-sm text-slate-500">Commerçant</span>
                <span className="text-right text-sm font-semibold text-slate-900">
                  {quote.partner?.nom}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-sm text-slate-500">Montant des marchandises</span>
                <span className="text-right text-sm font-semibold text-slate-900">
                  {formatFcfa(quote.montant_achat)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-sm text-slate-500">Points débités</span>
                <span className="text-right text-sm font-semibold text-slate-900">
                  {formatNumber(quote.points_utilisables)} points
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-sm text-slate-500">Réduction obtenue</span>
                <span className="text-right text-sm font-bold text-naatal-green">
                  -{formatFcfa(quote.reduction_fcfa)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 pt-2.5">
                <span className="text-sm font-semibold text-slate-700">Reste à payer</span>
                <span className="text-right font-display text-lg font-extrabold text-slate-900">
                  {formatFcfa(quote.reste_a_payer)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-naatal-green-light/70 px-3 py-2">
                <span className="text-xs font-semibold text-naatal-green-dark">
                  Points après transaction
                </span>
                <span className="text-sm font-bold text-naatal-green-dark">
                  {formatNumber(quote.points_apres)} points
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3.5 text-xs leading-relaxed text-emerald-900">
              <Lock size={15} className="mt-0.5 shrink-0 text-naatal-green" />
              <p>
                En confirmant, vous autorisez le débit immédiat et définitif de{' '}
                <strong>{formatNumber(quote.points_utilisables)} points</strong> de votre
                portefeuille. Le QR code sera invalidé pour empêcher toute double transaction.
              </p>
            </div>

            {confirmError && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{confirmError}</span>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PayerAvecPoints;
