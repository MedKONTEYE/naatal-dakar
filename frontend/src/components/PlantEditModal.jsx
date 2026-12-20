import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { AlertCircle, Camera, Save } from 'lucide-react';
import Modal from './Modal';
import {
  PLANT_CATEGORY_LABELS,
  PLANT_LIFE_LABELS,
  PLANT_PUBLICATION_LABELS,
  uploadPlantImage
} from '../utils/plantHelpers';

const PlantEditModal = ({ open, plant, isAdmin = false, onClose, onSuccess }) => {
  const [form, setForm] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !plant) return;
    setForm({
      nom_commun: plant.nom_commun || '',
      nom_scientifique: plant.nom_scientifique || '',
      famille_botanique: plant.famille_botanique || '',
      categorie: plant.categorie || 'arbre',
      description: plant.description || '',
      quartier: plant.quartier || '',
      adresse: plant.adresse || '',
      statut_vie: plant.statut_vie || 'jeune_pousse',
      notes: plant.notes || '',
      hauteur: plant.hauteur ?? '',
      diametre_tronc: plant.diametre_tronc ?? '',
      statut_publication: plant.statut_publication || 'en_attente',
      motif_refus: plant.motif_refus || ''
    });
    setPhotoFile(null);
    setError('');
  }, [open, plant]);

  if (!form) return null;

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      let photoUrl;
      if (photoFile) {
        const uploaded = await uploadPlantImage(photoFile);
        photoUrl = uploaded?.url;
      }
      const payload = {
        nom_commun: form.nom_commun,
        nom_scientifique: form.nom_scientifique,
        famille_botanique: form.famille_botanique,
        categorie: form.categorie,
        description: form.description,
        quartier: form.quartier,
        adresse: form.adresse,
        statut_vie: form.statut_vie,
        notes: form.notes,
        hauteur: form.hauteur === '' ? null : Number(form.hauteur),
        diametre_tronc: form.diametre_tronc === '' ? null : Number(form.diametre_tronc),
        ...(photoUrl ? { photo_url: photoUrl, legende_photo: 'Photo mise à jour depuis la fiche' } : {})
      };
      const response = await axios.put(`/api/plants/${plant.id}`, payload);
      let finalResponse = response;
      if (isAdmin && form.statut_publication !== plant.statut_publication) {
        finalResponse = await axios.patch(`/api/plants/${plant.id}/status`, {
          statut_publication: form.statut_publication,
          motif_refus: form.motif_refus
        });
      }
      onSuccess?.(finalResponse.data);
      onClose?.();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'La mise à jour de la fiche a échoué. Vérifiez les informations saisies.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Modifier la fiche"
      subtitle={`${plant.nom_commun} · ${plant.code}`}
      size="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" /> {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-field" htmlFor="edit-nom-commun">Nom commun</label>
            <input
              id="edit-nom-commun"
              className="input-field"
              value={form.nom_commun}
              onChange={(event) => update('nom_commun', event.target.value)}
              maxLength={150}
              required
            />
          </div>
          <div>
            <label className="label-field" htmlFor="edit-nom-scientifique">Nom scientifique</label>
            <input
              id="edit-nom-scientifique"
              className="input-field"
              value={form.nom_scientifique}
              onChange={(event) => update('nom_scientifique', event.target.value)}
              maxLength={200}
            />
          </div>
          <div>
            <label className="label-field" htmlFor="edit-famille">Famille botanique</label>
            <input
              id="edit-famille"
              className="input-field"
              value={form.famille_botanique}
              onChange={(event) => update('famille_botanique', event.target.value)}
              maxLength={150}
            />
          </div>
          <div>
            <label className="label-field" htmlFor="edit-categorie">Catégorie</label>
            <select
              id="edit-categorie"
              className="input-field"
              value={form.categorie}
              onChange={(event) => update('categorie', event.target.value)}
            >
              {Object.entries(PLANT_CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field" htmlFor="edit-etat">État de la plante</label>
            <select
              id="edit-etat"
              className="input-field"
              value={form.statut_vie}
              onChange={(event) => update('statut_vie', event.target.value)}
            >
              {Object.entries(PLANT_LIFE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field" htmlFor="edit-quartier">Quartier</label>
            <input
              id="edit-quartier"
              className="input-field"
              value={form.quartier}
              onChange={(event) => update('quartier', event.target.value)}
              maxLength={150}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label-field" htmlFor="edit-adresse">Adresse / lieu-dit</label>
            <input
              id="edit-adresse"
              className="input-field"
              value={form.adresse}
              onChange={(event) => update('adresse', event.target.value)}
              maxLength={255}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label-field" htmlFor="edit-description">Description</label>
            <textarea
              id="edit-description"
              className="input-field min-h-[90px] resize-y"
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              maxLength={3000}
            />
          </div>
          <div>
            <label className="label-field" htmlFor="edit-hauteur">Hauteur (m)</label>
            <input
              id="edit-hauteur"
              type="number"
              min="0"
              max="200"
              step="0.1"
              className="input-field"
              value={form.hauteur}
              onChange={(event) => update('hauteur', event.target.value)}
            />
          </div>
          <div>
            <label className="label-field" htmlFor="edit-diametre">Diamètre du tronc (cm)</label>
            <input
              id="edit-diametre"
              type="number"
              min="0"
              max="10000"
              step="1"
              className="input-field"
              value={form.diametre_tronc}
              onChange={(event) => update('diametre_tronc', event.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label-field" htmlFor="edit-notes">Informations complémentaires</label>
            <textarea
              id="edit-notes"
              className="input-field min-h-[70px] resize-y"
              value={form.notes}
              onChange={(event) => update('notes', event.target.value)}
              maxLength={3000}
            />
          </div>
          <label className="block rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-3 sm:col-span-2">
            <span className="flex items-center gap-2 text-xs font-semibold text-naatal-green-dark">
              <Camera size={14} /> Ajouter une nouvelle photo de suivi (facultatif)
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="mt-2 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-naatal-green file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              onChange={(event) => setPhotoFile(event.target.files?.[0] || null)}
            />
            {photoFile && <span className="mt-1 block truncate text-[11px] font-medium text-naatal-green">{photoFile.name}</span>}
          </label>
        </div>

        {isAdmin && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-800">Statut administratif</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label-field" htmlFor="edit-publication">Publication</label>
                <select
                  id="edit-publication"
                  className="input-field"
                  value={form.statut_publication}
                  onChange={(event) => update('statut_publication', event.target.value)}
                >
                  {Object.entries(PLANT_PUBLICATION_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              {['refuse', 'archive'].includes(form.statut_publication) && (
                <div>
                  <label className="label-field" htmlFor="edit-motif">Motif</label>
                  <input
                    id="edit-motif"
                    className="input-field"
                    value={form.motif_refus}
                    onChange={(event) => update('motif_refus', event.target.value)}
                    placeholder="Motif du refus ou de l’archivage"
                    maxLength={255}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save size={16} /> {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default PlantEditModal;
