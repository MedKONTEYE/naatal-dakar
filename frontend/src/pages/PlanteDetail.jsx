import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Droplets,
  Eye,
  Heart,
  Leaf,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sprout,
  TreePine,
  Users,
  XCircle
} from 'lucide-react';
import Logo from '../components/Logo';
import PlantQrCard from '../components/PlantQrCard';
import PlantInterventionModal from '../components/PlantInterventionModal';
import PlantEditModal from '../components/PlantEditModal';
import { useAuth } from '../context/AuthContext';
import {
  formatDateTimeFr,
  formatDateTimeLongFr,
  INTERVENTION_STATUS_LABELS,
  PLANT_CATEGORY_LABELS,
  PLANT_LIFE_LABELS,
  PLANT_PUBLICATION_LABELS
} from '../utils/plantHelpers';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
});

const plantIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const statusTone = {
  en_attente: 'bg-amber-50 text-amber-700 border-amber-200',
  valide: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  refuse: 'bg-rose-50 text-rose-700 border-rose-200'
};

const lifeTone = {
  jeune_pousse: 'bg-lime-50 text-lime-700 border-lime-200',
  en_croissance: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  adulte: 'bg-teal-50 text-teal-700 border-teal-200',
  malade: 'bg-amber-50 text-amber-700 border-amber-200',
  degrade: 'bg-orange-50 text-orange-700 border-orange-200',
  mort: 'bg-slate-100 text-slate-600 border-slate-200',
  deplace: 'bg-sky-50 text-sky-700 border-sky-200',
  supprime: 'bg-rose-50 text-rose-700 border-rose-200'
};

const InfoTile = ({ icon: Icon, label, value, hint }) => (
  <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-3.5">
    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
      <Icon size={13} className="text-naatal-green" /> {label}
    </p>
    <p className="mt-1.5 text-sm font-semibold text-slate-900">{value || '—'}</p>
    {hint && <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>}
  </div>
);

const PlantMap = ({ coord, name, quartier }) => {
  if (!Array.isArray(coord) || coord.length < 2) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-100">
      <MapContainer
        center={coord}
        zoom={16}
        scrollWheelZoom={false}
        style={{ height: '250px', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={coord} icon={plantIcon}>
          <Popup>
            <div className="p-1">
              <p className="font-semibold text-slate-900">{name}</p>
              <p className="text-xs text-slate-600">{quartier}</p>
            </div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
};

const PlanteDetail = ({ publicMode = false }) => {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [activePhoto, setActivePhoto] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const endpoint = publicMode ? `/api/plants/public/${encodeURIComponent(id)}` : `/api/plants/${encodeURIComponent(id)}`;
      const response = await axios.get(endpoint);
      setPlant(response.data?.data || null);
      setActivePhoto(0);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Impossible de charger la fiche de cette plante.'
      );
      setPlant(null);
    } finally {
      setLoading(false);
    }
  }, [id, publicMode]);

  useEffect(() => {
    load();
  }, [load]);

  const photos = useMemo(() => {
    if (!plant) return [];
    const list = [...(plant.photos || [])];
    if (plant.photo_url && !list.some((item) => item.url === plant.photo_url)) {
      list.unshift({ id: 'main', url: plant.photo_url, type: 'initiale', created_at: plant.created_at });
    }
    return list;
  }, [plant]);

  const toggleFollow = async () => {
    if (!plant || followBusy) return;
    setFollowBusy(true);
    setNotice('');
    try {
      if (plant.is_following) {
        const response = await axios.delete(`/api/plants/${plant.id}/follow`);
        setPlant((current) => ({
          ...current,
          is_following: false,
          abonnes: response.data?.data?.abonnes ?? current.abonnes
        }));
      } else {
        const response = await axios.post(`/api/plants/${plant.id}/follow`);
        setPlant((current) => ({
          ...current,
          is_following: true,
          abonnes: response.data?.data?.abonnes ?? current.abonnes
        }));
      }
    } catch (requestError) {
      setNotice(requestError.response?.data?.message || 'Impossible de modifier le suivi de cette plante.');
    } finally {
      setFollowBusy(false);
    }
  };

  const handleInterventionSuccess = (payload) => {
    setNotice(payload?.message || 'Intervention déclarée. Elle sera vérifiée par un agent.');
    load();
  };

  const regenerateQr = async () => {
    if (!plant || !window.confirm('Régénérer le QR code ? L’ancien QR sera désactivé et ne pourra plus ouvrir la fiche publique.')) {
      return;
    }
    try {
      const response = await axios.post(`/api/plants/${plant.id}/qr/regenerate`);
      setPlant(response.data?.data || plant);
      setNotice(response.data?.message || 'Nouveau QR code généré.');
    } catch (requestError) {
      setNotice(requestError.response?.data?.message || 'Impossible de régénérer le QR code.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-naatal-green/20 border-t-naatal-green" />
      </div>
    );
  }

  if (error || !plant) {
    return (
      <div className={publicMode ? 'min-h-screen bg-naatal-cream px-4 py-10' : ''}>
        <div className="mx-auto max-w-lg rounded-3xl border border-rose-100 bg-white p-8 text-center shadow-card">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle size={26} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">Fiche indisponible</h1>
          <p className="mt-2 text-sm text-slate-600">{error || 'Cette plante est introuvable.'}</p>
          <Link to={publicMode ? '/login' : '/plantes'} className="btn-primary mt-5">
            {publicMode ? 'Accéder à Naatal Dakar' : 'Retour à l’inventaire'}
          </Link>
        </div>
      </div>
    );
  }

  const canParticipate = plant.peut_participer || (publicMode && Boolean(user));
  const loginLink = `/login`;

  const content = (
    <div className="space-y-6">
      {notice && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">{notice}</div>
          <button type="button" onClick={() => setNotice('')} className="text-emerald-700/60 hover:text-emerald-900">
            <XCircle size={16} />
          </button>
        </div>
      )}

      {plant.statut_publication === 'en_attente' && !publicMode && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <Clock size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Fiche en attente de validation</p>
            <p className="mt-1 text-amber-700">
              Le QR code est déjà généré. La fiche sera publique et les interventions ouvertes dès qu’un
              administrateur l’aura validée.
            </p>
          </div>
        </div>
      )}

      {plant.statut_publication === 'refuse' && !publicMode && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Fiche refusée</p>
            <p className="mt-1">{plant.motif_refus || 'Contactez l’administration pour plus d’informations.'}</p>
          </div>
        </div>
      )}

      <div className="premium-card overflow-hidden">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative min-h-[280px] bg-emerald-950">
            {photos[activePhoto]?.url || plant.photo_url ? (
              <img
                src={photos[activePhoto]?.url || plant.photo_url}
                alt={plant.nom_commun}
                className="h-full max-h-[480px] min-h-[280px] w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 bg-gradient-to-br from-emerald-900 to-emerald-700 text-emerald-100">
                <TreePine size={54} strokeWidth={1.4} />
                <span className="text-sm font-medium">Aucune photographie disponible</span>
              </div>
            )}
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-naatal-green-dark shadow-sm backdrop-blur">
                {PLANT_CATEGORY_LABELS[plant.categorie] || plant.categorie}
              </span>
              <span className={`rounded-full border px-3 py-1 text-[11px] font-bold shadow-sm ${lifeTone[plant.statut_vie] || 'border-white/20 bg-white/90 text-slate-700'}`}>
                {PLANT_LIFE_LABELS[plant.statut_vie] || plant.statut_vie}
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-naatal-green-light px-3 py-1 font-mono text-xs font-bold text-naatal-green-dark">
                  {plant.code}
                </span>
                {!publicMode && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
                    {PLANT_PUBLICATION_LABELS[plant.statut_publication] || plant.statut_publication}
                  </span>
                )}
                {plant.alertes_actives > 0 && (
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-700">
                    {plant.alertes_actives} alerte(s)
                  </span>
                )}
              </div>
              <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
                {plant.nom_commun}
              </h1>
              {plant.nom_scientifique && (
                <p className="mt-1 font-serif text-lg italic text-slate-500">{plant.nom_scientifique}</p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} className="text-naatal-green" /> {plant.quartier || 'Localisation non renseignée'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={15} className="text-naatal-green" />
                  {formatDateTimeFr(plant.date_plantation)}
                </span>
              </div>
              {plant.description && (
                <p className="mt-4 text-sm leading-relaxed text-slate-600">{plant.description}</p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {canParticipate ? (
                <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
                  <Droplets size={16} /> Participer à l’entretien
                </button>
              ) : publicMode ? (
                <Link
                  to={loginLink}
                  state={{ from: { pathname: `/plantes/${plant.id}` } }}
                  className="btn-primary"
                >
                  <ShieldCheck size={16} /> Se connecter pour participer
                </Link>
              ) : null}
              {user ? (
                <button type="button" onClick={toggleFollow} disabled={followBusy} className="btn-secondary">
                  <Heart size={16} className={plant.is_following ? 'fill-rose-500 text-rose-500' : ''} />
                  {plant.is_following ? 'Suivi' : 'Suivre la plante'}
                </button>
              ) : (
                <Link to={loginLink} className="btn-secondary">
                  <Heart size={16} /> Suivre
                </Link>
              )}
              {!publicMode && plant.can_manage && (
                <button type="button" onClick={() => setEditOpen(true)} className="btn-secondary">
                  <RefreshCw size={16} /> Modifier
                </button>
              )}
              {!publicMode && (
                <Link to="/plantes" className="btn-ghost">
                  <ArrowLeft size={16} /> Inventaire
                </Link>
              )}
            </div>
          </div>
        </div>

        {photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto border-t border-slate-100 bg-slate-50/70 p-3">
            {photos.map((photo, index) => (
              <button
                key={photo.id || index}
                type="button"
                onClick={() => setActivePhoto(index)}
                className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                  activePhoto === index ? 'border-naatal-green shadow-sm' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={photo.url} alt={photo.legende || plant.nom_commun} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <CheckCircle2 size={14} className="text-naatal-green" /> Interventions validées
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">{plant.interventions_validees}</p>
        </div>
        <div className="surface-card p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <Sprout size={14} className="text-naatal-green" /> Green Points générés
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-naatal-green">{plant.points_generes}</p>
        </div>
        <div className="surface-card p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <Users size={14} className="text-naatal-green" /> Citoyens qui suivent
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">{plant.abonnes}</p>
        </div>
        <div className="surface-card p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <Clock size={14} className="text-naatal-green" /> Dernière intervention
          </p>
          <p className="mt-2 text-sm font-bold text-slate-900">{formatDateTimeFr(plant.derniere_intervention)}</p>
          {plant.interventions_en_attente > 0 && (
            <p className="mt-1 text-[11px] font-medium text-amber-700">{plant.interventions_en_attente} en attente</p>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">Informations de la plante</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <InfoTile icon={Leaf} label="Nom scientifique" value={plant.nom_scientifique} />
              <InfoTile icon={TreePine} label="Famille botanique" value={plant.famille_botanique} />
              <InfoTile icon={MapPin} label="Quartier / adresse" value={plant.quartier} hint={plant.adresse} />
              <InfoTile icon={CalendarDays} label="Date de plantation / observation" value={formatDateTimeFr(plant.date_plantation)} />
              <InfoTile icon={Sprout} label="État actuel" value={PLANT_LIFE_LABELS[plant.statut_vie] || plant.statut_vie} />
              <InfoTile icon={QrCode} label="Identifiant unique" value={plant.code} hint={plant.qr?.qr_url || plant.qr_code_url} />
            </div>
            {(plant.hauteur || plant.diametre_tronc) && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {plant.hauteur && <InfoTile icon={TreePine} label="Hauteur" value={`${plant.hauteur} m`} />}
                {plant.diametre_tronc && <InfoTile icon={TreePine} label="Diamètre du tronc" value={`${plant.diametre_tronc} cm`} />}
              </div>
            )}
            {plant.notes && (
              <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Informations complémentaires</p>
                <p className="mt-1.5 whitespace-pre-line leading-relaxed">{plant.notes}</p>
              </div>
            )}
            {Array.isArray(plant.coord) && (
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">Localisation sur la carte</p>
                <PlantMap coord={plant.coord} name={plant.nom_commun} quartier={plant.quartier} />
              </div>
            )}
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Historique des entretiens</h2>
                <p className="text-xs text-slate-500">Actions déclarées, validées ou rejetées autour de cette plante.</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
                {plant.interventions?.length || 0} déclaration(s)
              </span>
            </div>

            {plant.interventions?.length ? (
              <div className="mt-5 space-y-4">
                {plant.interventions.map((item) => (
                  <article key={item.id} className="rounded-2xl border border-slate-200/80 bg-white p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          item.statut === 'valide' ? 'bg-emerald-50 text-emerald-600' : item.statut === 'refuse' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
                        }`}>
                          {item.statut === 'valide' ? <CheckCircle2 size={18} /> : item.statut === 'refuse' ? <XCircle size={18} /> : <Clock size={18} />}
                        </span>
                        <div>
                          <h3 className="font-semibold text-slate-900">{item.type_label}</h3>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatDateTimeLongFr(item.date_intervention)} · {item.contributeur}
                          </p>
                        </div>
                      </div>
                      <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusTone[item.statut] || 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                        {INTERVENTION_STATUS_LABELS[item.statut] || item.statut}
                      </span>
                    </div>
                    {item.description && (
                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{item.description}</p>
                    )}
                    {item.motif_refus && item.statut === 'refuse' && (
                      <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                        Motif du rejet : {item.motif_refus}
                      </p>
                    )}
                    {item.verification_notes && (
                      <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">
                        Vérification : {item.verification_notes}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {item.photo_proof_url && (
                        <a href={item.photo_proof_url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-slate-200">
                          <img src={item.photo_proof_url} alt="Justificatif" className="h-20 w-28 object-cover transition hover:scale-105" />
                        </a>
                      )}
                      {item.photo_avant_url && (
                        <a href={item.photo_avant_url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-slate-200">
                          <img src={item.photo_avant_url} alt="Avant intervention" className="h-20 w-28 object-cover transition hover:scale-105" />
                        </a>
                      )}
                      {item.photo_apres_url && (
                        <a href={item.photo_apres_url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-slate-200">
                          <img src={item.photo_apres_url} alt="Après intervention" className="h-20 w-28 object-cover transition hover:scale-105" />
                        </a>
                      )}
                      {item.statut === 'valide' && Number(item.points_accordes) > 0 && (
                        <span className="ml-auto rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                          +{item.points_accordes} Green Points
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-8 text-center">
                <Droplets size={28} className="mx-auto text-naatal-green/60" />
                <p className="mt-2 text-sm font-semibold text-slate-700">Aucune intervention déclarée pour le moment.</p>
                <p className="mt-1 text-xs text-slate-500">Soyez le premier à prendre soin de cette plante.</p>
              </div>
            )}
          </section>

          {plant.historique_statuts?.length > 0 && (
            <section className="surface-card p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold text-slate-900">Évolution de la plante</h2>
              <div className="mt-4 space-y-3">
                {plant.historique_statuts.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-naatal-green ring-4 ring-emerald-50" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">
                        {item.ancien_statut ? `${item.ancien_statut} → ${item.nouveau_statut}` : item.nouveau_statut}
                      </p>
                      <p className="text-xs text-slate-500">{formatDateTimeLongFr(item.created_at)}</p>
                      {item.motif && <p className="mt-0.5 text-xs text-slate-600">{item.motif}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-5">
          {!publicMode && (
            <PlantQrCard plant={plant} compact onRegenerate={isAdmin ? regenerateQr : null} />
          )}

          <section className="surface-card p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <Users size={17} className="text-naatal-green" /> Contributeurs
            </h2>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Les noms sont partiellement masqués pour respecter la confidentialité des citoyens.
            </p>
            {plant.contributeurs?.length ? (
              <div className="mt-4 space-y-2.5">
                {plant.contributeurs.map((item, index) => (
                  <div key={`${item.label}-${index}`} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-naatal-green-dark">
                        {item.label.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">{item.label}</span>
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">{item.interventions} action(s)</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">Aucun contributeur enregistré.</p>
            )}
          </section>

          {plant.is_owner && !publicMode && (
            <section className="rounded-3xl border border-emerald-100 bg-emerald-50/60 p-5">
              <p className="flex items-center gap-2 text-sm font-bold text-naatal-green-dark">
                <Eye size={16} /> Fiche que vous avez créée
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Vous pouvez suivre son entretien et participer aux interventions. La validation des fiches et
                des points est assurée par l’administration.
              </p>
            </section>
          )}

          {publicMode && (
            <section className="rounded-3xl border border-emerald-100 bg-emerald-50/60 p-5 text-center">
              <Logo size="small" />
              <p className="mt-3 text-sm font-semibold text-naatal-green-dark">Chaque arbre compte.</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Connectez-vous pour déclarer un entretien, suivre cette plante et gagner des Green Points.
              </p>
              <Link
                to={loginLink}
                state={{ from: { pathname: `/plantes/${plant.id}` } }}
                className="btn-primary mt-4 w-full"
              >
                <ShieldCheck size={16} /> Se connecter
              </Link>
            </section>
          )}
        </aside>
      </div>

      <PlantInterventionModal
        open={modalOpen}
        plant={plant}
        onClose={() => setModalOpen(false)}
        onSuccess={handleInterventionSuccess}
      />
      <PlantEditModal
        open={editOpen}
        plant={plant}
        isAdmin={isAdmin}
        onClose={() => setEditOpen(false)}
        onSuccess={(payload) => {
          setNotice(payload?.message || 'Fiche mise à jour.');
          load();
        }}
      />
    </div>
  );

  if (publicMode) {
    return (
      <div className="min-h-screen bg-naatal-cream">
        <header className="border-b border-emerald-900/10 bg-white/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link to="/" className="shrink-0">
              <Logo size="small" />
            </Link>
            <div className="flex items-center gap-2">
              {user ? (
                <Link to="/plantes" className="btn-secondary !py-2 text-xs">
                  Mon espace
                </Link>
              ) : (
                <Link to="/login" className="btn-primary !py-2 text-xs">
                  Se connecter
                </Link>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{content}</main>
        <footer className="border-t border-emerald-900/10 bg-white/60 py-6 text-center text-xs text-slate-500">
          Naatal Dakar — Green Rewards · Inventaire végétal citoyen
        </footer>
      </div>
    );
  }

  return <div className="mx-auto max-w-6xl animate-fade-up">{content}</div>;
};

export default PlanteDetail;
