import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { AlertCircle, Camera, CheckCircle2, Clock, LocateFixed, Send } from 'lucide-react';
import Modal from './Modal';
import { INTERVENTION_LABELS, uploadPlantImage } from '../utils/plantHelpers';

const todayInput = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const timeInput = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

const PhotoField = ({ label, file, onChange, required = false, hint }) => (
  <label className="block rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-3 transition hover:border-naatal-green/50">
    <span className="flex items-center gap-2 text-xs font-semibold text-naatal-green-dark">
      <Camera size={14} /> {label} {required && <span className="text-rose-500">*</span>}
    </span>
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp,image/gif"
      className="mt-2 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-naatal-green file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
      onChange={(event) => onChange(event.target.files?.[0] || null)}
    />
    {hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}
    {file && <span className="mt-1 block truncate text-[11px] font-medium text-naatal-green">{file.name}</span>}
  </label>
);

const PlantInterventionModal = ({ open, plant, onClose, onSuccess }) => {
  const [type, setType] = useState('arroser');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(todayInput());
  const [time, setTime] = useState(timeInput());
  const [proofFile, setProofFile] = useState(null);
  const [beforeFile, setBeforeFile] = useState(null);
  const [afterFile, setAfterFile] = useState(null);
  const [coord, setCoord] = useState(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [rewards, setRewards] = useState(null);

  useEffect(() => {
    if (!open) return;
    setType('arroser');
    setDescription('');
    setDate(todayInput());
    setTime(timeInput());
    setProofFile(null);
    setBeforeFile(null);
    setAfterFile(null);
    setCoord(null);
    setError('');
    axios
      .get('/api/admin/eco/rewards')
      .then((response) => setRewards(response.data?.data || null))
      .catch(() => setRewards(null));
  }, [open]);

  const pointForType = useMemo(() => {
    if (!rewards) return null;
    const map = {
      arroser: 'arroser_arbre',
      entretien: 'entretenir_arbre',
      plantation: 'plantation_arbre',
      compost: 'compost_sol',
      protection: 'protection_arbre',
      signalement: 'signalement_alerte',
      reboisement: 'reboisement',
      nettoyage: 'nettoyage_collectif',
      autre: 'autre_action'
    };
    return Number(rewards[map[type]] || 0);
  }, [rewards, type]);

  const locate = () => {
    if (!navigator.geolocation) {
      setError('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoord([position.coords.latitude, position.coords.longitude]);
        setLocating(false);
      },
      () => {
        setError('Impossible d’obtenir votre position. Vous pouvez soumettre sans localisation.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!plant?.id) return;
    if (!proofFile) {
      setError('Ajoutez une photographie justificative de votre intervention.');
      return;
    }
    if (description.trim().length < 5) {
      setError('Décrivez brièvement votre intervention (5 caractères minimum).');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const proof = await uploadPlantImage(proofFile);
      const before = beforeFile ? await uploadPlantImage(beforeFile) : null;
      const after = afterFile ? await uploadPlantImage(afterFile) : null;
      const response = await axios.post('/api/tree-interventions', {
        arbre_id: plant.id,
        plant_code: plant.code || plant.id,
        type_intervention: type,
        description: description.trim(),
        date_intervention: date,
        heure_intervention: time,
        coord_gps: coord,
        photo_proof_url: proof?.url,
        photo_hash: proof?.hash,
        photo_avant_url: before?.url || null,
        photo_apres_url: after?.url || null,
        source: 'qr'
      });
      onSuccess?.(response.data);
      onClose?.();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Impossible de déclarer cette intervention. Vérifiez les informations et réessayez.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Participer à l’entretien"
      subtitle={`${plant?.nom_commun || 'Plante'} · ${plant?.code || plant?.id || ''}`}
      size="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs text-naatal-green-dark">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 size={15} /> Vérification sans intelligence artificielle
          </p>
          <p className="mt-1 leading-relaxed text-slate-600">
            Votre déclaration est rattachée au QR code et à l’identifiant de la plante. Un agent vérifiera
            les justificatifs, la localisation et les règles de fréquence avant de créditer les Green Points.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" /> {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-field" htmlFor="intervention-type">Type d’action</label>
            <select
              id="intervention-type"
              className="input-field"
              value={type}
              onChange={(event) => setType(event.target.value)}
            >
              {Object.entries(INTERVENTION_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            {pointForType !== null && (
              <p className="mt-1.5 text-[11px] font-semibold text-naatal-green">
                {pointForType} Green Points après validation
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-field" htmlFor="intervention-date">Date</label>
              <input
                id="intervention-date"
                type="date"
                className="input-field"
                value={date}
                max={todayInput()}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </div>
            <div>
              <label className="label-field" htmlFor="intervention-time">Heure</label>
              <input
                id="intervention-time"
                type="time"
                className="input-field"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                required
              />
            </div>
          </div>
        </div>

        <div>
          <label className="label-field" htmlFor="intervention-description">Description de l’intervention</label>
          <textarea
            id="intervention-description"
            className="input-field min-h-[96px] resize-y"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Ex. Arrosage copieux avec 10 litres d’eau, retrait des mauvaises herbes au pied de la plante..."
            maxLength={3000}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <PhotoField
            label="Photo justificative"
            file={proofFile}
            onChange={setProofFile}
            required
            hint="Photo après l’intervention"
          />
          <PhotoField label="Photo avant (facultatif)" file={beforeFile} onChange={setBeforeFile} />
          <PhotoField label="Photo après (facultatif)" file={afterFile} onChange={setAfterFile} />
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-600">
            <p className="flex items-center gap-1.5 font-semibold text-slate-800">
              <LocateFixed size={14} /> Localisation de l’intervention
            </p>
            <p className="mt-1">
              {coord
                ? `${coord[0].toFixed(5)}, ${coord[1].toFixed(5)}`
                : 'Facultative — aide l’agent à vérifier la proximité de la plante.'}
            </p>
          </div>
          <button type="button" onClick={locate} disabled={locating} className="btn-secondary !py-2 text-xs">
            <LocateFixed size={14} /> {locating ? 'Localisation...' : coord ? 'Position enregistrée' : 'Utiliser ma position'}
          </button>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? <Clock size={16} className="animate-spin" /> : <Send size={16} />}
            {submitting ? 'Envoi en cours...' : 'Soumettre l’intervention'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default PlantInterventionModal;
