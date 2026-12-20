import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Heart,
  Leaf,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  TreePine,
  Users
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PlantesAdminPanel from '../components/PlantesAdminPanel';
import {
  formatDateTimeFr,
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

const plantMarkerIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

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

const StatCard = ({ icon: Icon, label, value, hint, tone = 'emerald' }) => {
  const tones = {
    emerald: 'bg-emerald-50 text-naatal-green',
    teal: 'bg-teal-50 text-teal-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-600',
    slate: 'bg-slate-100 text-slate-600'
  };
  return (
    <div className="surface-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${tones[tone] || tones.emerald}`}>
          <Icon size={19} />
        </span>
      </div>
    </div>
  );
};

const PlantCard = ({ plant }) => (
  <Link
    to={`/plantes/${plant.id}`}
    className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-card"
  >
    <div className="relative h-44 overflow-hidden bg-emerald-950">
      {plant.photo_url ? (
        <img
          src={plant.photo_url}
          alt={plant.nom_commun}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-900 to-emerald-700 text-emerald-100">
          <TreePine size={44} strokeWidth={1.4} />
        </div>
      )}
      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
        <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-naatal-green-dark backdrop-blur">
          {PLANT_CATEGORY_LABELS[plant.categorie] || plant.categorie}
        </span>
        <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold backdrop-blur ${lifeTone[plant.statut_vie] || 'border-white/20 bg-white/90 text-slate-700'}`}>
          {PLANT_LIFE_LABELS[plant.statut_vie] || plant.statut_vie}
        </span>
      </div>
      {plant.statut_publication !== 'publie' && (
        <span className="absolute right-3 top-3 rounded-full bg-amber-100/95 px-2.5 py-1 text-[10px] font-bold text-amber-800">
          {PLANT_PUBLICATION_LABELS[plant.statut_publication] || plant.statut_publication}
        </span>
      )}
    </div>
    <div className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-display text-lg font-bold text-slate-900 group-hover:text-naatal-green">
            {plant.nom_commun}
          </h3>
          <p className="truncate text-xs italic text-slate-500">{plant.nom_scientifique || 'Nom scientifique non renseigné'}</p>
        </div>
        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 font-mono text-[10px] font-bold text-naatal-green-dark">
          {plant.code}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1">
          <MapPin size={13} className="text-naatal-green" /> {plant.quartier || 'Dakar'}
        </span>
        <span className="inline-flex items-center gap-1">
          <Sprout size={13} className="text-naatal-green" /> {plant.points_generes} pts
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        <span>{plant.interventions_validees} intervention(s) validée(s)</span>
        <span className="font-semibold text-naatal-green">Voir la fiche →</span>
      </div>
    </div>
  </Link>
);

const Plantes = () => {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [categorie, setCategorie] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const tabs = useMemo(() => {
    const base = [
      { id: 'overview', label: 'Vue d’ensemble' },
      { id: 'mine', label: 'Mes plantes' },
      { id: 'public', label: 'Découvrir' },
      { id: 'following', label: 'Suivies' }
    ];
    if (isAdmin) base.push({ id: 'admin', label: 'Administration' });
    return base;
  }, [isAdmin]);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get('/api/plants/stats');
      setStats(response.data?.data || null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Impossible de charger le tableau de bord environnemental.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats, reloadKey]);

  useEffect(() => {
    if (['overview', 'admin'].includes(activeTab)) return;
    let cancelled = false;
    setListLoading(true);
    axios
      .get('/api/plants', {
        params: {
          scope: activeTab,
          search: search.trim() || undefined,
          categorie: categorie || undefined,
          limit: 60
        }
      })
      .then((response) => {
        if (!cancelled) setPlants(response.data?.data || []);
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(requestError.response?.data?.message || 'Impossible de charger les plantes.');
          setPlants([]);
        }
      })
      .finally(() => {
        if (!cancelled) setListLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, search, categorie, reloadKey]);

  const refresh = () => setReloadKey((key) => key + 1);

  const mapPlants = (stats?.carte || []).filter(
    (item) => Array.isArray(item.coord) && item.coord.length >= 2
  );

  return (
    <div className="mx-auto max-w-7xl animate-fade-up space-y-6">
      <div className="premium-card relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0B3B2E] via-[#0D5A43] to-[#0E8A5F]" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-44 w-44 rounded-full bg-naatal-gold/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 p-6 text-white sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-100 backdrop-blur">
              <Leaf size={14} /> Inventaire végétal citoyen
            </p>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-4xl">
              Plantes & arbres de Dakar
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50/80">
              Chaque plante possède un identifiant unique et un QR code permanent. Enregistrez de nouvelles
              fiches, participez à leur entretien et gagnez des Green Points après validation.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/plantes/nouvelle" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-naatal-green-dark shadow-lg transition hover:-translate-y-0.5">
                <Plus size={17} /> Ajouter une plante ou un arbre
              </Link>
              <Link to="/scan-arbre" className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15">
                <Search size={16} /> Scanner un QR code
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-3 lg:min-w-[360px]">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-100/70">Plantes</p>
              <p className="mt-1 font-display text-2xl font-bold">{stats?.total_plantes ?? '—'}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-100/70">Arbres</p>
              <p className="mt-1 font-display text-2xl font-bold">{stats?.total_arbres ?? '—'}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-100/70">Points</p>
              <p className="mt-1 font-display text-2xl font-bold">{stats?.points_distribues ?? '—'}</p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/80 p-1.5 shadow-sm backdrop-blur">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-naatal-green text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={refresh} className="btn-secondary !py-2 text-xs">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Actualiser
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {loading && !stats ? (
            <div className="flex h-48 items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-naatal-green/20 border-t-naatal-green" />
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={TreePine} label="Plantes enregistrées" value={stats?.total_plantes ?? 0} hint={`${stats?.total_publiees ?? 0} publiée(s)`} />
                <StatCard icon={Leaf} label="Arbres & arbustes" value={stats?.total_arbres ?? 0} tone="teal" />
                <StatCard icon={Sprout} label="Arbres entretenus" value={stats?.arbres_entretenus ?? 0} tone="emerald" />
                <StatCard icon={CheckCircle2} label="Interventions validées" value={stats?.interventions_validees ?? 0} hint={`${stats?.interventions_en_attente ?? 0} en attente`} tone="teal" />
                <StatCard icon={Users} label="Participants" value={stats?.participants ?? 0} tone="slate" />
                <StatCard icon={Sparkles} label="Green Points distribués" value={stats?.points_distribues ?? 0} tone="amber" />
                <StatCard icon={Clock} label="Plantes en attente" value={stats?.plantes_en_attente ?? 0} hint="Validation administrative" tone="amber" />
                <StatCard icon={Bell} label="Alertes actives" value={stats?.alertes_actives ?? 0} hint="Signalements en attente" tone="rose" />
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
                <section className="surface-card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                    <div>
                      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                        <MapPin size={18} className="text-naatal-green" /> Répartition géographique
                      </h2>
                      <p className="text-xs text-slate-500">Cliquez sur un marqueur pour ouvrir la fiche de la plante.</p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-naatal-green">
                      {mapPlants.length} point(s)
                    </span>
                  </div>
                  {mapPlants.length > 0 ? (
                    <div className="h-[420px] w-full">
                      <MapContainer
                        center={[14.7167, -17.4677]}
                        zoom={12}
                        scrollWheelZoom={false}
                        style={{ height: '100%', width: '100%' }}
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {mapPlants.map((item) => (
                          <Marker key={item.id} position={item.coord} icon={plantMarkerIcon}>
                            <Popup>
                              <div className="min-w-[170px] p-1">
                                <p className="font-semibold text-slate-900">{item.nom_commun}</p>
                                <p className="mt-0.5 font-mono text-[10px] text-naatal-green">{item.code}</p>
                                <p className="mt-1 text-xs text-slate-600">{item.quartier || 'Dakar'}</p>
                                <Link
                                  to={`/plantes/${item.id}`}
                                  className="mt-2 inline-block rounded-lg bg-naatal-green px-2.5 py-1 text-[11px] font-semibold text-white"
                                >
                                  Ouvrir la fiche
                                </Link>
                              </div>
                            </Popup>
                          </Marker>
                        ))}
                      </MapContainer>
                    </div>
                  ) : (
                    <div className="flex h-[320px] flex-col items-center justify-center gap-2 px-6 text-center text-slate-500">
                      <MapPin size={34} className="text-naatal-green/40" />
                      <p className="text-sm font-semibold text-slate-700">Aucune plante géolocalisée pour le moment.</p>
                      <p className="text-xs">Ajoutez des coordonnées GPS lors de l’enregistrement pour alimenter la carte.</p>
                    </div>
                  )}
                </section>

                <div className="space-y-6">
                  <section className="surface-card p-5">
                    <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                      <TreePine size={18} className="text-naatal-green" /> Dernières plantes publiées
                    </h2>
                    <div className="mt-4 space-y-3">
                      {stats?.recentes?.length ? (
                        stats.recentes.map((plant) => (
                          <Link
                            key={plant.id}
                            to={`/plantes/${plant.id}`}
                            className="flex items-center gap-3 rounded-2xl border border-slate-100 p-2.5 transition hover:border-emerald-200 hover:bg-emerald-50/40"
                          >
                            {plant.photo_url ? (
                              <img src={plant.photo_url} alt={plant.nom_commun} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                            ) : (
                              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-naatal-green">
                                <Leaf size={18} />
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-900">{plant.nom_commun}</p>
                              <p className="truncate text-[11px] text-slate-500">{plant.code} · {plant.quartier || 'Dakar'}</p>
                            </div>
                            <span className="text-[11px] font-semibold text-naatal-green">{plant.points_generes} pts</span>
                          </Link>
                        ))
                      ) : (
                        <p className="rounded-2xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
                          Aucune plante publiée pour le moment.
                        </p>
                      )}
                    </div>
                  </section>

                  <section className="surface-card p-5">
                    <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                      <ShieldCheck size={18} className="text-naatal-green" /> Répartition par catégorie
                    </h2>
                    <div className="mt-4 space-y-2.5">
                      {(stats?.repartition_categories || []).map((item) => (
                        <div key={item.categorie} className="flex items-center justify-between gap-3 text-xs">
                          <span className="font-medium text-slate-600">{PLANT_CATEGORY_LABELS[item.categorie] || item.categorie}</span>
                          <div className="flex flex-1 items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                                style={{
                                  width: `${Math.max(8, Math.round((item.total / Math.max(1, stats?.total_plantes || 1)) * 100))}%`
                                }}
                              />
                            </div>
                            <span className="w-6 text-right font-bold text-slate-800">{item.total}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {['mine', 'public', 'following'].includes(activeTab) && (
        <div className="space-y-4">
          <div className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                className="input-field !pl-10"
                placeholder="Rechercher par nom, code, quartier..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <select
              className="input-field sm:w-56"
              value={categorie}
              onChange={(event) => setCategorie(event.target.value)}
            >
              <option value="">Toutes les catégories</option>
              {Object.entries(PLANT_CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <span className="text-xs font-semibold text-slate-500">
              {listLoading ? 'Chargement...' : `${plants.length} plante(s)`}
            </span>
          </div>

          {listLoading ? (
            <div className="flex h-48 items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-naatal-green/20 border-t-naatal-green" />
            </div>
          ) : plants.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {plants.map((plant) => (
                <PlantCard key={plant.id} plant={plant} />
              ))}
            </div>
          ) : (
            <div className="surface-card flex flex-col items-center justify-center gap-2 p-12 text-center">
              <TreePine size={38} className="text-naatal-green/40" />
              <p className="font-display text-lg font-bold text-slate-800">
                {activeTab === 'mine' ? 'Vous n’avez encore enregistré ou suivi aucune plante.' : 'Aucune plante trouvée.'}
              </p>
              <p className="max-w-md text-sm text-slate-500">
                {activeTab === 'mine'
                  ? 'Ajoutez une plante ou explorez l’inventaire pour suivre les arbres de Dakar.'
                  : 'Modifiez votre recherche ou explorez une autre catégorie.'}
              </p>
              <Link to="/plantes/nouvelle" className="btn-primary mt-3">
                <Plus size={16} /> Ajouter une plante
              </Link>
            </div>
          )}
        </div>
      )}

      {activeTab === 'admin' && isAdmin && (
        <PlantesAdminPanel onChanged={refresh} />
      )}

      <div className="rounded-3xl border border-emerald-100 bg-emerald-50/50 p-4 text-xs text-slate-600 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <p className="flex items-start gap-2">
          <Heart size={16} className="mt-0.5 shrink-0 text-naatal-green" />
          <span>
            Chaque fiche est reliée à un QR code unique et à un historique conservé, même en cas de maladie,
            de déplacement ou de suppression logique de la plante.
          </span>
        </p>
        <span className="mt-2 inline-flex shrink-0 items-center gap-1.5 font-semibold text-naatal-green-dark sm:mt-0">
          <Leaf size={14} /> {user?.nom || 'Citoyen'} · Naatal Dakar
        </span>
      </div>
    </div>
  );
};

export default Plantes;
