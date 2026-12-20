import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Leaf,
  Plus,
  RefreshCw,
  ShieldCheck,
  TreePine,
  XCircle
} from 'lucide-react';
import {
  formatDateTimeFr,
  INTERVENTION_LABELS,
  INTERVENTION_STATUS_LABELS,
  PLANT_CATEGORY_LABELS,
  PLANT_LIFE_LABELS,
  PLANT_PUBLICATION_LABELS
} from '../utils/plantHelpers';

const emptySpecies = {
  nom_commun: '',
  nom_scientifique: '',
  famille_botanique: '',
  categorie: 'arbre',
  description: ''
};

const PlantesAdminPanel = ({ onChanged }) => {
  const [pendingPlants, setPendingPlants] = useState([]);
  const [pendingInterventions, setPendingInterventions] = useState([]);
  const [recentInterventions, setRecentInterventions] = useState([]);
  const [species, setSpecies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [speciesForm, setSpeciesForm] = useState(emptySpecies);
  const [editingSpeciesId, setEditingSpeciesId] = useState(null);
  const [speciesSaving, setSpeciesSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [plantsResponse, interventionsResponse, speciesResponse, historyResponse] = await Promise.all([
        axios.get('/api/plants', { params: { scope: 'all', statut_publication: 'en_attente', limit: 100 } }),
        axios.get('/api/tree-interventions', { params: { statut: 'en_attente', limit: 100 } }),
        axios.get('/api/plants/catalog', { params: { include_inactive: 1 } }),
        axios.get('/api/tree-interventions', { params: { limit: 20 } })
      ]);
      setPendingPlants(plantsResponse.data?.data || []);
      setPendingInterventions(interventionsResponse.data?.data || []);
      setSpecies(speciesResponse.data?.data || []);
      setRecentInterventions(historyResponse.data?.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Impossible de charger l’espace d’administration.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const flash = (message) => {
    setNotice(message);
    setTimeout(() => setNotice(''), 4000);
  };

  const approvePlant = async (plant) => {
    setBusy(`plant-${plant.id}`);
    setError('');
    try {
      const response = await axios.patch(`/api/plants/${plant.id}/status`, { statut_publication: 'publie' });
      flash(response.data?.message || 'Plante validée et publiée.');
      await load();
      onChanged?.();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Validation impossible.');
    } finally {
      setBusy('');
    }
  };

  const refusePlant = async (plant) => {
    const motif = window.prompt(`Motif du refus pour « ${plant.nom_commun} » :`, 'Informations botaniques incomplètes');
    if (motif === null) return;
    setBusy(`plant-${plant.id}`);
    setError('');
    try {
      const response = await axios.patch(`/api/plants/${plant.id}/status`, {
        statut_publication: 'refuse',
        motif_refus: motif
      });
      flash(response.data?.message || 'Plante refusée.');
      await load();
      onChanged?.();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Refus impossible.');
    } finally {
      setBusy('');
    }
  };

  const validateIntervention = async (intervention, statut) => {
    let motif = '';
    if (statut === 'refuse') {
      motif = window.prompt('Motif du rejet de l’intervention :', 'Justificatif insuffisant');
      if (motif === null) return;
    }
    setBusy(`intervention-${intervention.id}`);
    setError('');
    try {
      const response = await axios.put(`/api/tree-interventions/${intervention.id}`, {
        statut,
        motif_refus: motif
      });
      flash(response.data?.message || 'Intervention traitée.');
      await load();
      onChanged?.();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Traitement impossible.');
    } finally {
      setBusy('');
    }
  };

  const addSpecies = async (event) => {
    event.preventDefault();
    if (!speciesForm.nom_commun.trim()) {
      setError('Le nom commun de l’espèce est requis.');
      return;
    }
    setSpeciesSaving(true);
    setError('');
    try {
      const response = editingSpeciesId
        ? await axios.put(`/api/plants/catalog/${editingSpeciesId}`, speciesForm)
        : await axios.post('/api/plants/catalog', speciesForm);
      flash(response.data?.message || 'Catalogue mis à jour.');
      setSpeciesForm(emptySpecies);
      setEditingSpeciesId(null);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Ajout impossible.');
    } finally {
      setSpeciesSaving(false);
    }
  };

  const editSpecies = (item) => {
    setEditingSpeciesId(item.id);
    setSpeciesForm({
      nom_commun: item.nom_commun || '',
      nom_scientifique: item.nom_scientifique || '',
      famille_botanique: item.famille_botanique || '',
      categorie: item.categorie || 'arbre',
      description: item.description || ''
    });
  };

  const toggleSpecies = async (item) => {
    setBusy(`species-${item.id}`);
    setError('');
    try {
      await axios.put(`/api/plants/catalog/${item.id}`, { actif: !Number(item.actif) });
      await load();
      flash(`Espèce « ${item.nom_commun} » ${Number(item.actif) ? 'désactivée' : 'réactivée'}.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Mise à jour impossible.');
    } finally {
      setBusy('');
    }
  };

  const downloadExport = async (type) => {
    setBusy(`export-${type}`);
    setError('');
    try {
      const response = await axios.get('/api/plants/export', {
        params: { type },
        responseType: 'blob'
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `naatal-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError('Export impossible. Vérifiez vos droits d’accès.');
    } finally {
      setBusy('');
    }
  };

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-naatal-green/20 border-t-naatal-green" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}
      {notice && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> {notice}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="surface-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                <TreePine size={18} className="text-naatal-green" /> Nouvelles plantes à valider
              </h2>
              <p className="text-xs text-slate-500">Vérifiez les informations botaniques avant publication.</p>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
              {pendingPlants.length}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {pendingPlants.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                Aucune plante en attente.
              </p>
            ) : (
              pendingPlants.map((plant) => (
                <article key={plant.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex gap-3">
                    {plant.photo_url ? (
                      <img src={plant.photo_url} alt={plant.nom_commun} className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-naatal-green">
                        <Leaf size={24} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-slate-900">{plant.nom_commun}</h3>
                          <p className="font-mono text-[11px] text-naatal-green">{plant.code}</p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {PLANT_LIFE_LABELS[plant.statut_vie] || plant.statut_vie}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {plant.quartier} · {plant.createur_nom || 'Citoyen'} · {formatDateTimeFr(plant.date_plantation)}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {plant.nom_scientifique || 'Nom scientifique non renseigné'} · {PLANT_CATEGORY_LABELS[plant.categorie] || plant.categorie}
                      </p>
                      {plant.description && <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{plant.description}</p>}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link to={`/plantes/${plant.id}`} className="btn-ghost !px-2.5 !py-1.5 text-xs">Voir la fiche</Link>
                    <button
                      type="button"
                      onClick={() => approvePlant(plant)}
                      disabled={busy === `plant-${plant.id}`}
                      className="btn-primary !px-3 !py-1.5 text-xs"
                    >
                      <CheckCircle2 size={14} /> Valider et publier
                    </button>
                    <button
                      type="button"
                      onClick={() => refusePlant(plant)}
                      disabled={busy === `plant-${plant.id}`}
                      className="btn-secondary !px-3 !py-1.5 text-xs text-rose-700"
                    >
                      <XCircle size={14} /> Refuser
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="surface-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                <Clock size={18} className="text-naatal-green" /> Interventions à vérifier
              </h2>
              <p className="text-xs text-slate-500">Consultez les justificatifs, la localisation et l’historique.</p>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
              {pendingInterventions.length}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {pendingInterventions.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                Aucune intervention en attente.
              </p>
            ) : (
              pendingInterventions.map((item) => (
                <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {INTERVENTION_LABELS[item.type_intervention] || item.type_intervention}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.espece || 'Plante'} ({item.arbre_code || item.arbre_id}) · {item.utilisateur_nom || item.utilisateur_email}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatDateTimeFr(item.date_intervention)} · {item.heure_intervention || ''} · {item.quartier || ''}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                      {Number(item.points_accordes || 0)} pts
                    </span>
                  </div>
                  {item.description && <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.description}</p>}
                  {item.verification_notes && (
                    <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
                      {item.verification_notes}
                    </p>
                  )}
                  {item.distance_metres !== null && item.distance_metres !== undefined && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Distance déclarée : {Number(item.distance_metres)} m de la plante
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.photo_proof_url && (
                      <a href={item.photo_proof_url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-slate-200">
                        <img src={item.photo_proof_url} alt="Justificatif" className="h-16 w-24 object-cover" />
                      </a>
                    )}
                    {item.photo_avant_url && (
                      <a href={item.photo_avant_url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-slate-200">
                        <img src={item.photo_avant_url} alt="Avant" className="h-16 w-24 object-cover" />
                      </a>
                    )}
                    {item.photo_apres_url && (
                      <a href={item.photo_apres_url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-slate-200">
                        <img src={item.photo_apres_url} alt="Après" className="h-16 w-24 object-cover" />
                      </a>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link to={`/plantes/${item.arbre_id}`} className="btn-ghost !px-2.5 !py-1.5 text-xs">Ouvrir la fiche</Link>
                    <button
                      type="button"
                      onClick={() => validateIntervention(item, 'valide')}
                      disabled={busy === `intervention-${item.id}`}
                      className="btn-primary !px-3 !py-1.5 text-xs"
                    >
                      <CheckCircle2 size={14} /> Valider
                    </button>
                    <button
                      type="button"
                      onClick={() => validateIntervention(item, 'refuse')}
                      disabled={busy === `intervention-${item.id}`}
                      className="btn-secondary !px-3 !py-1.5 text-xs text-rose-700"
                    >
                      <XCircle size={14} /> Rejeter
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>

          <details className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/50 p-3">
            <summary className="cursor-pointer text-xs font-bold text-slate-700">
              Dernières déclarations d’intervention (tous statuts)
            </summary>
            <div className="mt-3 space-y-2">
              {recentInterventions.length === 0 ? (
                <p className="text-xs text-slate-500">Aucune déclaration enregistrée.</p>
              ) : (
                recentInterventions.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800">
                        {INTERVENTION_LABELS[item.type_intervention] || item.type_intervention}
                        {' · '}
                        {item.espece || item.arbre_code || item.arbre_id}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatDateTimeFr(item.date_intervention)} · {item.utilisateur_nom || 'Citoyen'}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        item.statut === 'valide'
                          ? 'bg-emerald-50 text-emerald-700'
                          : item.statut === 'refuse'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {INTERVENTION_STATUS_LABELS[item.statut] || item.statut}
                    </span>
                  </div>
                ))
              )}
            </div>
          </details>
        </section>
      </div>

      <section className="surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
              <ShieldCheck size={18} className="text-naatal-green" /> Catalogue botanique
            </h2>
            <p className="text-xs text-slate-500">Gérez les espèces proposées aux citoyens.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => downloadExport('plants')} disabled={busy === 'export-plants'} className="btn-secondary !py-2 text-xs">
              <Download size={14} /> Exporter les plantes
            </button>
            <button type="button" onClick={() => downloadExport('interventions')} disabled={busy === 'export-interventions'} className="btn-secondary !py-2 text-xs">
              <FileText size={14} /> Exporter les interventions
            </button>
            <button type="button" onClick={load} className="btn-ghost !py-2 text-xs">
              <RefreshCw size={14} /> Rafraîchir
            </button>
          </div>
        </div>

        <form onSubmit={addSpecies} className="mt-5 grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <input
            className="input-field !py-2 text-xs"
            placeholder="Nom commun *"
            value={speciesForm.nom_commun}
            onChange={(event) => setSpeciesForm({ ...speciesForm, nom_commun: event.target.value })}
            required
          />
          <input
            className="input-field !py-2 text-xs"
            placeholder="Nom scientifique"
            value={speciesForm.nom_scientifique}
            onChange={(event) => setSpeciesForm({ ...speciesForm, nom_scientifique: event.target.value })}
          />
          <input
            className="input-field !py-2 text-xs"
            placeholder="Famille"
            value={speciesForm.famille_botanique}
            onChange={(event) => setSpeciesForm({ ...speciesForm, famille_botanique: event.target.value })}
          />
          <select
            className="input-field !py-2 text-xs"
            value={speciesForm.categorie}
            onChange={(event) => setSpeciesForm({ ...speciesForm, categorie: event.target.value })}
          >
            {Object.entries(PLANT_CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <button type="submit" disabled={speciesSaving} className="btn-primary !py-2 text-xs">
            <Plus size={14} /> {speciesSaving ? 'Enregistrement...' : editingSpeciesId ? 'Mettre à jour' : 'Ajouter au catalogue'}
          </button>
          {editingSpeciesId && (
            <button
              type="button"
              onClick={() => {
                setEditingSpeciesId(null);
                setSpeciesForm(emptySpecies);
              }}
              className="btn-secondary !py-2 text-xs lg:col-span-5"
            >
              Annuler la modification
            </button>
          )}
          <textarea
            className="input-field !py-2 text-xs sm:col-span-2 lg:col-span-5"
            rows={2}
            placeholder="Description de l’espèce (facultatif)"
            value={speciesForm.description}
            onChange={(event) => setSpeciesForm({ ...speciesForm, description: event.target.value })}
          />
        </form>

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {species.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{item.nom_commun}</p>
                <p className="truncate text-[11px] italic text-slate-500">{item.nom_scientifique || '—'}</p>
                <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                  {PLANT_CATEGORY_LABELS[item.categorie] || item.categorie} · {item.actif ? 'Actif' : 'Inactif'}
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => editSpecies(item)}
                  className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={() => toggleSpecies(item)}
                  disabled={busy === `species-${item.id}`}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                    item.actif ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  {item.actif ? 'Désactiver' : 'Activer'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default PlantesAdminPanel;
