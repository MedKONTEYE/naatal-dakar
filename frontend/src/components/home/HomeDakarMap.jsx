import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import axios from 'axios';
import { Info, LocateFixed, MapPin, Minus, Plus } from 'lucide-react';
import { useDataSync } from '../../context/DataSyncContext';
import { formatDateFr } from '../../utils/campagne';

const DAKAR_CENTER = [14.7255, -17.44];
const PREVIEW_ZOOM = 11.25;
const DAKAR_MAX_BOUNDS = [
  [14.42, -17.82],
  [15.08, -16.96]
];
const MAX_ZOOM = 17;
const FOCUS_ZOOM = 13.25;

const PILLARS = {
  reverdissement: {
    label: 'Reverdissement',
    color: '#0E8A5F',
    chip: 'bg-emerald-50 text-emerald-700',
    preview:
      'Plantations, arbres connectés par QR code et taux de survie suivis site par site.'
  },
  salubrite: {
    label: 'Salubrité',
    color: '#0284C7',
    chip: 'bg-sky-50 text-sky-700',
    preview: 'Collectes de déchets et tonnage traité suivis par zone et par période.'
  },
  mobilisation: {
    label: 'Mobilisation',
    color: '#D97706',
    chip: 'bg-amber-50 text-amber-700',
    preview:
      'Actions de sensibilisation, équipes de bénévoles et caravanes citoyennes coordonnées.'
  }
};

const PILLAR_ORDER = ['reverdissement', 'salubrite', 'mobilisation'];
const DEFAULT_PILLAR = 'reverdissement';

// Pictogrammes blancs intégrés aux marqueurs (aucune image externe requise).
const MARKER_GLYPHS = {
  reverdissement:
    '<path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z"/><path d="M12 22v-3"/>',
  salubrite:
    '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  mobilisation:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
};

// Points d'illustration répartis sur le territoire de Dakar, affichés aux
// visiteurs non connectés (l'espace de travail reste réservé aux comptes).
const PREVIEW_SITES = [
  {
    id: 'apercu-yoff',
    name: 'Yoff',
    pilier: 'reverdissement',
    position: [14.7515, -17.4725],
    labelPos: 'top',
    preview: true
  },
  {
    id: 'apercu-almadies',
    name: 'Almadies',
    pilier: 'reverdissement',
    position: [14.7449, -17.5165],
    labelPos: 'top',
    preview: true
  },
  {
    id: 'apercu-ouakam',
    name: 'Ouakam',
    pilier: 'reverdissement',
    position: [14.7215, -17.489],
    labelPos: 'bottom',
    preview: true
  },
  {
    id: 'apercu-plateau',
    name: 'Plateau',
    pilier: 'reverdissement',
    position: [14.6715, -17.4395],
    labelPos: 'bottom',
    preview: true
  },
  {
    id: 'apercu-hann',
    name: 'Hann',
    pilier: 'salubrite',
    position: [14.722, -17.426],
    labelPos: 'bottom',
    preview: true
  },
  {
    id: 'apercu-guediawaye',
    name: 'Guédiawaye',
    pilier: 'mobilisation',
    position: [14.7735, -17.4065],
    labelPos: 'top',
    preview: true
  },
  {
    id: 'apercu-pikine',
    name: 'Pikine',
    pilier: 'salubrite',
    position: [14.755, -17.389],
    labelPos: 'bottom',
    preview: true
  },
  {
    id: 'apercu-thiaroye',
    name: 'Thiaroye',
    pilier: 'mobilisation',
    position: [14.742, -17.355],
    labelPos: 'top',
    preview: true
  },
  {
    id: 'apercu-rufisque',
    name: 'Rufisque',
    pilier: 'reverdissement',
    position: [14.7205, -17.2765],
    labelPos: 'left',
    preview: true
  }
];

const INTERVENTION_STATUS = {
  en_cours: { label: 'En cours', className: 'bg-emerald-50 text-emerald-700' },
  planifiee: { label: 'Planifiée', className: 'bg-amber-50 text-amber-700' },
  terminee: { label: 'Terminée', className: 'bg-slate-100 text-slate-600' },
  annulee: { label: 'Annulée', className: 'bg-rose-50 text-rose-700' }
};

const PROGRESS_UNITS = {
  arbres: 'arbres',
  tonnes: 'tonnes',
  citoyens: 'citoyens'
};

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });

const formatNumber = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return '';
  return number.toLocaleString('fr-FR');
};

const normalizeIntervention = (item, index) => {
  const coordinates = Array.isArray(item?.coord) ? item.coord.map(Number) : null;
  if (
    !coordinates ||
    coordinates.length !== 2 ||
    !Number.isFinite(coordinates[0]) ||
    !Number.isFinite(coordinates[1]) ||
    Math.abs(coordinates[0]) > 90 ||
    Math.abs(coordinates[1]) > 180
  ) {
    return null;
  }

  const pilier = PILLARS[item.pilier] ? item.pilier : DEFAULT_PILLAR;
  const name = item.quartier || item.titre || 'Site';

  return {
    id: `intervention-${item.id ?? index}`,
    name,
    label: name,
    labelPos: 'top',
    pilier,
    position: [coordinates[0], coordinates[1]],
    titre: item.titre || 'Intervention',
    quartier: item.quartier || '',
    date: item.date || '',
    statut: item.statut || '',
    objectifs: item.objectifs,
    realisations: item.realisations,
    preview: false
  };
};

const getProgress = (site) => {
  const objectifs = site.objectifs;
  const realisations = site.realisations;
  if (
    !objectifs ||
    !realisations ||
    typeof objectifs !== 'object' ||
    typeof realisations !== 'object'
  ) {
    return null;
  }

  const key = Object.keys(objectifs).find(
    (candidate) =>
      typeof objectifs[candidate] === 'number' &&
      objectifs[candidate] > 0 &&
      typeof realisations[candidate] === 'number'
  );
  if (!key) return null;

  const target = Number(objectifs[key]);
  const done = Number(realisations[key]);
  if (!Number.isFinite(target) || !Number.isFinite(done) || target <= 0) return null;

  return {
    percent: Math.min(100, Math.max(0, Math.round((done / target) * 100))),
    done,
    target,
    unit: PROGRESS_UNITS[key] || key
  };
};

const buildMarkerIcon = (site, active, index) => {
  const pillar = PILLARS[site.pilier] || PILLARS[DEFAULT_PILLAR];
  const glyph = MARKER_GLYPHS[site.pilier] || MARKER_GLYPHS[DEFAULT_PILLAR];
  const label = site.label || site.name;
  const variant = site.preview ? 'is-preview' : 'is-live';

  const html = `
    <div class="home-map-pin ${variant}${active ? ' is-active' : ''}" style="--pin-color: ${pillar.color}">
      <span class="home-map-pin__halo" style="animation-delay: ${(index % 5) * 0.4}s"></span>
      <span class="home-map-pin__body" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${glyph}</svg>
      </span>
      <span class="home-map-pin__label home-map-pin__label--${site.labelPos || 'bottom'}">${escapeHtml(label)}</span>
    </div>`;

  return L.divIcon({
    className: 'home-map-marker',
    html,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -15]
  });
};

const SitePopup = ({ site }) => {
  const pillar = PILLARS[site.pilier] || PILLARS[DEFAULT_PILLAR];

  if (site.preview) {
    return (
      <div className="home-map-popup__body">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${pillar.chip}`}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: pillar.color }}
            aria-hidden="true"
          />
          {pillar.label}
        </span>
        <p className="mt-2 font-display text-[15px] font-bold leading-snug text-naatal-ink">
          {site.name}
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-slate-600">{pillar.preview}</p>
        <div className="mt-3 flex items-start gap-1.5 rounded-xl bg-[#F5F6F1] px-2.5 py-2 text-[11px] leading-snug text-slate-600">
          <Info size={13} className="mt-0.5 shrink-0 text-naatal-green" aria-hidden="true" />
          <span>
            Aperçu illustratif.{' '}
            <Link
              to="/login"
              className="font-semibold text-naatal-green-dark underline decoration-naatal-green/40 underline-offset-2 transition-colors hover:decoration-naatal-green"
            >
              Connectez-vous
            </Link>{' '}
            pour consulter la carte complète des interventions.
          </span>
        </div>
      </div>
    );
  }

  const status = INTERVENTION_STATUS[site.statut] || {
    label: site.statut || 'Non défini',
    className: 'bg-slate-100 text-slate-600'
  };
  const progress = getProgress(site);
  const dateLabel = site.date ? formatDateFr(site.date) : '';
  const locationLabel = [site.quartier, dateLabel].filter(Boolean).join(' · ');

  return (
    <div className="home-map-popup__body">
      <div className="flex flex-wrap items-center gap-1.5 pr-6">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] ${pillar.chip}`}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: pillar.color }}
            aria-hidden="true"
          />
          {pillar.label}
        </span>
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${status.className}`}
        >
          {status.label}
        </span>
      </div>

      <p className="mt-2 font-display text-[14.5px] font-bold leading-snug text-naatal-ink">
        {site.titre}
      </p>
      {locationLabel && (
        <p className="mt-1 flex items-start gap-1 text-[11.5px] font-medium leading-snug text-slate-500">
          <MapPin size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{locationLabel}</span>
        </p>
      )}

      {progress && (
        <div className="mt-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
            <span>Réalisation</span>
            <span className="text-right tabular-nums text-naatal-green-dark">
              {formatNumber(progress.done)} / {formatNumber(progress.target)} {progress.unit}
            </span>
          </div>
          <div
            className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
            aria-label={`Avancement de l'intervention ${site.titre}`}
          >
            <div
              className="h-full rounded-full"
              style={{ width: `${progress.percent}%`, backgroundColor: pillar.color }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

const HomeDakarMap = ({ user }) => {
  const { revision } = useDataSync();
  const [sites, setSites] = useState(PREVIEW_SITES);
  const [mode, setMode] = useState('preview');
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const [activeId, setActiveId] = useState(null);
  const [mapReady, setMapReady] = useState(false);

  const mapRef = useRef(null);
  const sitesRef = useRef(sites);
  sitesRef.current = sites;

  const sessionKey = user ? user.id || user.email || 'session' : null;

  useEffect(() => {
    if (!sessionKey) {
      setSites(PREVIEW_SITES);
      setMode('preview');
      setLoading(false);
      setFilter('all');
      return undefined;
    }

    let cancelled = false;
    setLoading(true);

    axios
      .get('/api/interventions')
      .then((response) => {
        if (cancelled) return;
        const items = Array.isArray(response.data?.data) ? response.data.data : [];
        setSites(items.map(normalizeIntervention).filter(Boolean));
        setMode('live');
        setFilter('all');
      })
      .catch(() => {
        if (cancelled) return;
        // En cas d'indisponibilité de l'API, on conserve l'aperçu illustratif.
        setSites(PREVIEW_SITES);
        setMode('preview');
        setFilter('all');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sessionKey, revision]);

  const filteredSites = useMemo(
    () => (filter === 'all' ? sites : sites.filter((site) => site.pilier === filter)),
    [sites, filter]
  );

  const boundsKey = useMemo(
    () =>
      sites
        .map((site) => `${site.position[0].toFixed(4)},${site.position[1].toFixed(4)}`)
        .sort()
        .join('|'),
    [sites]
  );

  const fitToSites = useCallback((list, animate) => {
    const map = mapRef.current;
    if (!map || !list || list.length === 0) return;

    const bounds = L.latLngBounds(list.map((site) => site.position));
    const size = map.getSize();
    // Les libellés des points d'aperçu ne s'affichent que lorsque la carte
    // dispose de suffisamment de largeur (voir la container query en CSS).
    const compact = size.x < 460;
    const includesPreview = list.some((site) => site.preview);

    const paddingX = compact ? 26 : 44;
    const paddingTop = compact ? 30 : includesPreview ? 54 : 38;
    const paddingBottom = compact ? 30 : includesPreview ? 86 : 44;

    map.fitBounds(bounds, {
      paddingTopLeft: [paddingX, paddingTop],
      paddingBottomRight: [paddingX, paddingBottom],
      maxZoom: FOCUS_ZOOM,
      animate
    });
  }, []);

  useEffect(() => {
    if (!mapReady) return undefined;

    const timer = window.setTimeout(() => {
      const map = mapRef.current;
      if (!map) return;
      map.invalidateSize();
      fitToSites(sitesRef.current, false);
    }, 90);

    return () => window.clearTimeout(timer);
  }, [mapReady, boundsKey, fitToSites]);

  useEffect(() => {
    if (!mapReady) return undefined;

    let timer = null;
    const handleResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const map = mapRef.current;
        if (!map) return;
        map.invalidateSize();
        fitToSites(sitesRef.current, false);
      }, 200);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, [mapReady, boundsKey, fitToSites]);

  useEffect(() => {
    if (activeId && !filteredSites.some((site) => site.id === activeId)) {
      setActiveId(null);
    }
  }, [filteredSites, activeId]);

  // Ferme la fiche ouverte avec Échap, même lorsque la carte n'a pas le focus
  // (par exemple après un clic sur un marqueur).
  useEffect(() => {
    if (!activeId) return undefined;

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      mapRef.current?.closePopup();
      setActiveId(null);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeId]);

  const handleMapReady = useCallback(() => setMapReady(true), []);

  const handlePopupAdd = useCallback((event) => {
    const closeButton = event.target
      .getElement()
      ?.querySelector('.leaflet-popup-close-button');
    if (closeButton) {
      closeButton.setAttribute('aria-label', 'Fermer la fiche');
      closeButton.setAttribute('title', 'Fermer');
    }
  }, []);

  const centreOnSites = () => fitToSites(sitesRef.current, true);

  const handleFilter = (value) => {
    setFilter(value);
  };

  const syncing = loading && mode !== 'live';
  const modeBadge = syncing
    ? { label: 'Synchronisation', className: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' }
    : mode === 'live'
      ? { label: 'En direct', className: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' }
      : { label: 'Aperçu', className: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' };

  const pointLabel =
    mode === 'live'
      ? `${filteredSites.length} intervention${filteredSites.length > 1 ? 's' : ''}`
      : `${filteredSites.length} site${filteredSites.length > 1 ? 's' : ''}`;

  return (
    <div className="overflow-hidden rounded-[1.55rem] border border-emerald-950/[0.07] bg-white">
      {/* En-tête : titre, état des données et filtres par pilier */}
      <div className="space-y-2.5 px-3.5 pb-3 pt-3 sm:px-4 sm:pb-3.5 sm:pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-naatal-green-light text-naatal-green-dark sm:flex">
              <MapPin size={16} aria-hidden="true" />
            </span>
            <h3 className="truncate font-display text-[13px] font-bold tracking-[-0.01em] text-naatal-ink sm:text-sm">
              Carte des interventions
            </h3>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${modeBadge.className}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${modeBadge.dot} ${
                  mode === 'live' && !loading ? 'animate-pulse' : ''
                }`}
                aria-hidden="true"
              />
              {modeBadge.label}
            </span>
          </div>
          <span className="hidden shrink-0 text-[11.5px] font-semibold text-slate-500 sm:inline">
            {syncing ? 'Chargement…' : pointLabel}
          </span>
        </div>

        <div
          className="home-map-filters no-scrollbar -mx-1 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          role="group"
          aria-label="Filtrer les points par pilier"
        >
          <button
            type="button"
            onClick={() => handleFilter('all')}
            aria-pressed={filter === 'all'}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20 ${
              filter === 'all'
                ? 'border-transparent bg-naatal-ink text-white shadow-sm'
                : 'border-emerald-950/10 bg-white text-slate-600 hover:border-naatal-green/30 hover:text-naatal-green-dark'
            }`}
          >
            Tous
            <span
              className={`tabular-nums ${filter === 'all' ? 'text-white/60' : 'text-slate-400'}`}
            >
              {sites.length}
            </span>
          </button>
          {PILLAR_ORDER.map((pillarId) => {
            const pillar = PILLARS[pillarId];
            const count = sites.filter((site) => site.pilier === pillarId).length;
            const active = filter === pillarId;

            return (
              <button
                key={pillarId}
                type="button"
                onClick={() => handleFilter(pillarId)}
                aria-pressed={active}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/20 ${
                  active
                    ? 'border-transparent bg-naatal-ink text-white shadow-sm'
                    : 'border-emerald-950/10 bg-white text-slate-600 hover:border-naatal-green/30 hover:text-naatal-green-dark'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: pillar.color }}
                  aria-hidden="true"
                />
                {pillar.label}
                <span className={`tabular-nums ${active ? 'text-white/60' : 'text-slate-400'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Carte interactive */}
      <div
        className="home-map-stage relative h-[350px] sm:h-[390px] xl:h-[400px]"
        role="region"
        aria-label="Carte interactive des interventions à Dakar"
      >
        <MapContainer
          ref={mapRef}
          center={DAKAR_CENTER}
          zoom={PREVIEW_ZOOM}
          zoomSnap={0.25}
          zoomDelta={0.5}
          minZoom={10}
          maxZoom={MAX_ZOOM}
          zoomControl={false}
          attributionControl={false}
          scrollWheelZoom={false}
          maxBounds={DAKAR_MAX_BOUNDS}
          maxBoundsViscosity={0.6}
          whenReady={handleMapReady}
          className="home-map h-full w-full"
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />

          {filteredSites.map((site, index) => (
            <Marker
              key={site.id}
              position={site.position}
              icon={buildMarkerIcon(site, activeId === site.id, index)}
              zIndexOffset={activeId === site.id ? 500 : 0}
              title={`${PILLARS[site.pilier]?.label || 'Site'} · ${site.label || site.name}`}
              eventHandlers={{
                click: () => setActiveId(site.id)
              }}
            >
              <Popup
                className="home-map-popup"
                maxWidth={280}
                autoPanPadding={[14, 24]}
                eventHandlers={{
                  add: handlePopupAdd,
                  remove: () => setActiveId((current) => (current === site.id ? null : current))
                }}
              >
                <SitePopup site={site} />
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {loading && sites.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-[640] flex items-center justify-center bg-white/50 backdrop-blur-[1px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-950/10 bg-white/95 px-3.5 py-2 text-[12px] font-semibold text-naatal-green-dark shadow-card">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-naatal-green/30 border-t-naatal-green" />
              Chargement des interventions…
            </span>
          </div>
        )}

        {!loading && sites.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-[640] flex items-center justify-center p-6">
            <p className="max-w-xs rounded-2xl border border-emerald-950/10 bg-white/95 px-4 py-3 text-center text-[12px] font-medium leading-relaxed text-slate-600 shadow-card backdrop-blur">
              Aucune intervention géolocalisée pour le moment.
            </p>
          </div>
        )}

        {/* Contrôles de zoom et de recentrage (masqués tant qu'une fiche est ouverte) */}
        <div
          className={`absolute right-3 top-3 z-[640] flex flex-col divide-y divide-emerald-950/[0.06] overflow-hidden rounded-xl border border-emerald-950/10 bg-white/95 shadow-card backdrop-blur transition-opacity duration-200 ${
            activeId ? 'invisible opacity-0' : 'visible opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Zoomer sur la carte"
            title="Zoomer"
            className="flex h-8 w-8 items-center justify-center text-naatal-green-dark transition-colors hover:bg-naatal-green-light/70 focus:outline-none focus-visible:bg-naatal-green-light"
          >
            <Plus size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Dézoomer sur la carte"
            title="Dézoomer"
            className="flex h-8 w-8 items-center justify-center text-naatal-green-dark transition-colors hover:bg-naatal-green-light/70 focus:outline-none focus-visible:bg-naatal-green-light"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={centreOnSites}
            aria-label="Recentrer la carte sur les interventions"
            title="Recentrer"
            className="flex h-8 w-8 items-center justify-center text-naatal-green-dark transition-colors hover:bg-naatal-green-light/70 focus:outline-none focus-visible:bg-naatal-green-light"
          >
            <LocateFixed size={15} aria-hidden="true" />
          </button>
        </div>

        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="absolute bottom-1.5 right-2.5 z-[640] rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium text-slate-600 backdrop-blur transition-colors hover:text-naatal-green-dark"
        >
          © OpenStreetMap
        </a>
      </div>
    </div>
  );
};

export default HomeDakarMap;
