import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { TreePine, Trash2, Users, UserCheck, TrendingUp, Sparkles, Gift } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import axios from 'axios';
import { useCampaign } from '../context/CampaignContext';
import { useDataSync } from '../context/DataSyncContext';
import { useProgramme } from '../context/ProgrammeContext';
import { formatDateFr } from '../utils/campagne';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { revision } = useDataSync();
  const { campagne: campagnePartagee } = useCampaign();
  const { programme, objectifs: objectifsPartages } = useProgramme();

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        const response = await axios.get('/api/dashboard');
        if (cancelled) return;
        setData(response.data);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError('Erreur lors du chargement des données du tableau de bord');
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [revision]);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-naatal-green"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        {error}
      </div>
    );
  }

  const kpis = [
    {
      title: 'Arbres plantés',
      icon: TreePine,
      realise: data?.realisations?.arbres || 0,
      objectif: data?.objectifs?.arbres ?? objectifsPartages?.arbres ?? 0,
      color: 'text-naatal-green',
      bgColor: 'bg-naatal-green-light'
    },
    {
      title: 'Déchets collectés',
      icon: Trash2,
      realise: data?.realisations?.dechets || 0,
      objectif: data?.objectifs?.dechets ?? objectifsPartages?.dechets ?? 0,
      unite: 'tonnes',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      title: 'Citoyens sensibilisés',
      icon: Users,
      realise: data?.realisations?.citoyensSensibilises || 0,
      objectif: data?.objectifs?.citoyensSensibilises ?? objectifsPartages?.citoyensSensibilises ?? 0,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    },
    {
      title: 'Participants actifs',
      icon: UserCheck,
      realise: data?.realisations?.participantsActifs || 0,
      objectif: data?.objectifs?.participantsActifs ?? objectifsPartages?.participantsActifs ?? 0,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50'
    }
  ];

  const pieData = [
    { name: 'Reverdissement', value: data?.parPilier?.reverdissement || 0, color: '#0E8A5F' },
    { name: 'Salubrité', value: data?.parPilier?.salubrite || 0, color: '#3B82F6' },
    { name: 'Mobilisation', value: data?.parPilier?.mobilisation || 0, color: '#8B5CF6' }
  ];

  // Ces deux indicateurs étaient figés dans l'interface : ils proviennent
  // désormais des interventions et des plantations réellement enregistrées.
  const interventionsPlanifiees = data?.parStatut?.planifiee ?? 0;
  const sitesAEntretenir = data?.sitesAEntretenir ?? 0;

  // Source unique : le contexte partagé, avec repli sur la réponse du tableau
  // de bord si l'appel dédié a échoué.
  const campagne = campagnePartagee || data?.campagne || null;
  const descriptionProgramme = programme?.description
    || `${programme?.nom || 'NAATAL DAKAR'} est l'initiative de ${programme?.initiative || 'la Ville de Dakar'} pour le reverdissement, la salubrité et la mobilisation citoyenne en faveur d'un Dakar plus vert et plus propre.`;

  // Le calendrier de campagne est piloté par l'administrateur : on n'affiche
  // jamais de date codée en dur dans l'interface.
  const etatCampagne = (() => {
    if (!campagne) return 'Période de campagne en cours de configuration';
    if (campagne.statut === 'planifiee') {
      const jours = campagne.joursAvantDebut;
      return `Début dans ${jours} jour${jours > 1 ? 's' : ''} — le ${formatDateFr(campagne.dateDebut)}`;
    }
    if (campagne.statut === 'terminee') {
      return `Campagne terminée le ${formatDateFr(campagne.dateFin)}`;
    }
    if (campagne.joursRestants === 0) {
      return `Dernier jour de la campagne • Jour ${campagne.jourActuel} sur ${campagne.dureeJours}`;
    }
    return `Jour ${campagne.jourActuel} sur ${campagne.dureeJours} • ${campagne.joursRestants} jour${campagne.joursRestants > 1 ? 's' : ''} restant${campagne.joursRestants > 1 ? 's' : ''}`;
  })();

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-naatal-green-dark via-[#0B4536] to-naatal-green p-6 text-white shadow-elevated lg:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-300/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-50">
              <Sparkles size={14} className="text-emerald-300" />
              {campagne?.libelle || 'Campagne — période à définir'}
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold leading-tight tracking-tight lg:text-4xl">
              Ensemble, faisons grandir l'avenir de Dakar.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-50/75 lg:text-base">
              {descriptionProgramme}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-emerald-100/75">
              {campagne && (
                <span className="rounded-full bg-white/10 px-2.5 py-1 font-medium text-white">
                  {campagne.statutLabel}
                </span>
              )}
              <span>{etatCampagne}</span>
            </div>
            {campagne && (
              <div className="mt-4 max-w-md">
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-emerald-300 to-white transition-all duration-500"
                    style={{ width: `${campagne.progression}%` }}
                  />
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
            <Link
              to="/green-rewards"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <Gift size={17} />
              Green Rewards
            </Link>
          </div>
        </div>
        <div className="relative mt-5 border-t border-white/10 pt-3 text-[11px] text-emerald-100/60">
          Données synchronisées avec la base • Objectifs prévisionnels distincts des réalisations
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi, index) => {
          const percentage = kpi.objectif > 0 ? Math.min(Math.round((kpi.realise / kpi.objectif) * 100), 100) : 0;
          return (
            <div
              key={index}
              className="surface-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className={`rounded-xl p-2.5 ${kpi.bgColor}`}>
                  <kpi.icon className={kpi.color} size={22} />
                </div>
                <span className="rounded-full bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-100">
                  {percentage}%
                </span>
              </div>
              <h3 className="mb-1 text-sm text-slate-500">{kpi.title}</h3>
              <p className="mb-1 font-display text-2xl font-extrabold text-slate-900">
                {kpi.realise.toLocaleString('fr-FR')} {kpi.unite || ''}
              </p>
              <p className="mb-3 text-xs text-slate-500">
                Objectif : {kpi.objectif.toLocaleString('fr-FR')} {kpi.unite || ''}
              </p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-2 rounded-full bg-gradient-to-r from-naatal-green to-emerald-400 transition-all duration-500"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts and Lists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Evolution Chart */}
        <div className="surface-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-naatal-green-light text-naatal-green-dark">
              <TrendingUp size={18} />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Évolution des réalisations ({campagne?.dureeJours || 30} jours)
              </h2>
              <p className="text-xs text-slate-500">
                Projection calculée à partir des réalisations en base
              </p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data?.evolution?.slice(-10)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f0" />
              <XAxis dataKey="jour" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  boxShadow: '0 12px 30px -16px rgba(11,59,46,0.25)'
                }}
              />
              <Line type="monotone" dataKey="arbres" stroke="#0E8A5F" strokeWidth={2.5} name="Arbres" />
              <Line type="monotone" dataKey="dechets" stroke="#3B82F6" strokeWidth={2} name="Déchets (t)" />
              <Line type="monotone" dataKey="citoyens" stroke="#8B5CF6" strokeWidth={2} name="Citoyens" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Activities by Pillar */}
        <div className="surface-card p-5">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
            Répartition par pilier
          </h2>
          <p className="mb-4 text-xs text-slate-500">Nombre d'interventions</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            {pieData.map((item, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-600">{item.name}</span>
                </div>
                <span className="font-semibold text-slate-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Latest Interventions */}
        <div className="surface-card p-5 lg:col-span-2">
          <h2 className="mb-4 font-display text-lg font-bold text-slate-900">
            Dernières interventions
          </h2>
          <div className="space-y-3">
            {data?.dernieresInterventions?.map((intervention) => (
              <div
                key={intervention.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 transition-colors hover:bg-white"
              >
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-slate-900">{intervention.titre}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {intervention.quartier} • {intervention.date}
                  </p>
                  <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    intervention.statut === 'terminee' ? 'bg-emerald-50 text-emerald-700' :
                    intervention.statut === 'en_cours' ? 'bg-blue-50 text-blue-700' :
                    intervention.statut === 'planifiee' ? 'bg-amber-50 text-amber-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {intervention.statut === 'terminee' ? 'Terminée' :
                     intervention.statut === 'en_cours' ? 'En cours' :
                     intervention.statut === 'planifiee' ? 'Planifiée' : 'Annulée'}
                  </span>
                </div>
                <span className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  intervention.pilier === 'reverdissement' ? 'bg-naatal-green-light text-naatal-green-dark' :
                  intervention.pilier === 'salubrite' ? 'bg-blue-50 text-blue-700' :
                  'bg-purple-50 text-purple-700'
                }`}>
                  {intervention.pilier === 'reverdissement' ? 'Reverdissement' :
                   intervention.pilier === 'salubrite' ? 'Salubrité' : 'Mobilisation'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions & Teams */}
        <div className="space-y-6">
          <div className="surface-card p-5">
            <h2 className="mb-4 font-display text-lg font-bold text-slate-900">
              Actions prioritaires
            </h2>
            <div className="space-y-2.5">
              <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-3.5">
                <p className="text-sm font-semibold text-amber-900">
                  {interventionsPlanifiees} intervention{interventionsPlanifiees > 1 ? 's' : ''} planifiée{interventionsPlanifiees > 1 ? 's' : ''}
                </p>
                <p className="mt-1 text-xs text-amber-700">
                  {interventionsPlanifiees > 0 ? 'À lancer selon le calendrier' : 'Aucune intervention en attente'}
                </p>
              </div>
              <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5">
                <p className="text-sm font-semibold text-blue-900">Suivi entretien plantations</p>
                <p className="mt-1 text-xs text-blue-700">
                  {sitesAEntretenir} site{sitesAEntretenir > 1 ? 's' : ''} nécessite{sitesAEntretenir > 1 ? 'nt' : ''} attention
                </p>
              </div>
            </div>
          </div>

          <div className="surface-card p-5">
            <h2 className="mb-4 font-display text-lg font-bold text-slate-900">
              Équipes mobilisées
            </h2>
            <div className="rounded-2xl bg-gradient-to-br from-naatal-green-light/80 to-emerald-50 p-4 text-center">
              <p className="font-display text-3xl font-extrabold text-naatal-green">
                {data?.equipesMobilisees || 0}
              </p>
              <p className="text-sm text-slate-600">sur {data?.totalEquipes || 0} équipes</p>
              <p className="mt-2 text-xs text-slate-500">Données enregistrées en base</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
