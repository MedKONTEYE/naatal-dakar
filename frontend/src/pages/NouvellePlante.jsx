import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronDown,
  Leaf,
  LocateFixed,
  MapPin,
  Plus,
  Save,
  Sparkles,
  TreePine,
  Upload
} from 'lucide-react';
import PlantQrCard from '../components/PlantQrCard';
import {
  PLANT_CATEGORY_LABELS,
  PLANT_LIFE_LABELS,
  uploadPlantImage
} from '../utils/plantHelpers';

const todayInput = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const initialForm = {
  espece_id: '',
  nom_commun: '',
  nom_scientifique: '',
  famille_botanique: '',
  categorie: 'arbre',
  description: '',
  date_plantation: todayInput(),
  quartier: '',
  adresse: '',
  statut_vie: 'jeune_pousse',
  notes: '',
  hauteur: '',
  diametre_tronc: '',
  photo_url: ''
};

const Field = ({ label, required, children, hint, className = '' }) => (
  <div className={className}>
    <label className="label-field">
      {label} {required && <span className="text-rose-500">*</span>}
    </label>
    {children}
    {hint && <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{hint}</p>}
  </div>
);

const NouvellePlante = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [species, setSpecies] = useState([]);
  const [speciesLoading, setSpeciesLoading] = useState(true);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [uploading, setUploading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [coord, setCoord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const isNewSpecies = form.espece_id === '__new__' || !form.espece_id;
  const selectedSpecies = useMemo(
    () => species.find((item) => item.id === form.espece_id) || null,
    [species, form.espece_id]
  );

  useEffect(() => {
    let mounted = true;
    axios
      .get('/api/plants/catalog')
      .then((response) => {
        if (mounted) setSpecies(response.data?.data || []);
      })
      .catch(() => {
        if (mounted) setSpecies([]);
      })
      .finally(() => {
        if (mounted) setSpeciesLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSpeciesChange = (value) => {
    if (value === '__new__') {
      setForm((current) => ({
        ...current,
        espece_id: '__new__',
        nom_commun: '',
        nom_scientifique: '',
        famille_botanique: '',
        categorie: 'arbre'
      }));
      return;
    }
    const selected = species.find((item) => item.id === value);
    if (!selected) {
      update('espece_id', value);
      return;
    }
    setForm((current) => ({
      ...current,
      espece_id: selected.id,
      nom_commun: selected.nom_commun,
      nom_scientifique: selected.nom_scientifique || '',
      famille_botanique: selected.famille_botanique || '',
      categorie: selected.categorie || current.categorie
    }));
  };

  const handlePhoto = async (file) => {
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setUploading(true);
    setError('');
    try {
      const uploaded = await uploadPlantImage(file);
      if (uploaded?.url) update('photo_url', uploaded.url);
    } catch (uploadError) {
      setError(
        uploadError.response?.data?.message ||
          'Le téléversement de la photographie a échoué. Réessayez avec une image de moins de 5 Mo.'
      );
    } finally {
      setUploading(false);
    }
  };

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
        setError('Impossible d’obtenir la position GPS. Vous pouvez saisir le quartier et l’adresse manuellement.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.quartier.trim()) {
      setError('Le quartier ou la localisation est requis.');
      return;
    }
    if (!form.espece_id && !form.nom_commun.trim()) {
      setError('Sélectionnez une espèce du catalogue ou renseignez le nom commun de la nouvelle espèce.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        espece_id: form.espece_id === '__new__' ? '' : form.espece_id,
        nom_commun: form.nom_commun.trim(),
        nom_scientifique: form.nom_scientifique.trim(),
        famille_botanique: form.famille_botanique.trim(),
        coord,
        hauteur: form.hauteur === '' ? null : Number(form.hauteur),
        diametre_tronc: form.diametre_tronc === '' ? null : Number(form.diametre_tronc)
      };
      const response = await axios.post('/api/plants', payload);
      setResult(response.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'L’enregistrement de la plante a échoué. Vérifiez les informations saisies.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (result?.data) {
    const plant = result.data;
    return (
      <div className="mx-auto max-w-5xl animate-fade-up space-y-6">
        <div className="premium-card overflow-hidden">
          <div className="bg-gradient-to-br from-[#0B3B2E] via-[#0E6B50] to-[#0E8A5F] px-6 py-8 text-white sm:px-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-100">
                  <CheckCircle2 size={14} /> Enregistrement réussi
                </p>
                <h1 className="mt-3 font-display text-3xl font-bold">{plant.nom_commun}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-emerald-50/80">
                  {result.message}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4 text-center backdrop-blur-sm">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-100/70">Identifiant permanent</p>
                <p className="mt-1 font-mono text-xl font-bold">{plant.code}</p>
              </div>
            </div>
          </div>
          <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_320px]">
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 text-sm text-naatal-green-dark">
                <p className="font-semibold">
                  {plant.statut_publication === 'publie'
                    ? 'Votre plante est publiée et son QR code est actif.'
                    : 'Votre fiche est en attente de validation par un administrateur.'}
                </p>
                <p className="mt-1 text-slate-600">
                  Le QR code est déjà généré et associé définitivement à cette plante. Vous pouvez le télécharger
                  dès maintenant ; la fiche deviendra publique après validation.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Localisation</p>
                  <p className="mt-1 font-semibold text-slate-900">{plant.quartier || '—'}</p>
                  <p className="text-xs text-slate-500">{plant.adresse || 'Adresse non renseignée'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">État initial</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {PLANT_LIFE_LABELS[plant.statut_vie] || plant.statut_vie}
                  </p>
                  <p className="text-xs text-slate-500">
                    {PLANT_CATEGORY_LABELS[plant.categorie] || plant.categorie}
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link to={`/plantes/${plant.id}`} className="btn-primary">
                  <Leaf size={16} /> Voir la fiche complète
                </Link>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setResult(null);
                    setForm({ ...initialForm, date_plantation: todayInput() });
                    setCoord(null);
                    setPhotoFile(null);
                    setPhotoPreview('');
                  }}
                >
                  <Plus size={16} /> Ajouter une autre plante
                </button>
                <Link to="/plantes" className="btn-ghost">Retour à l’inventaire</Link>
              </div>
            </div>
            <PlantQrCard plant={plant} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl animate-fade-up space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link to="/plantes" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-naatal-green hover:underline">
            <ArrowLeft size={16} /> Inventaire végétal
          </Link>
          <p className="section-eyebrow"><TreePine size={14} /> Nouvelle fiche citoyenne</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
            Ajouter une plante ou un arbre
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Renseignez les informations botaniques et géographiques. Un identifiant unique et un QR code
            permanent seront générés automatiquement. Votre fiche sera publiée après validation par un administrateur.
          </p>
        </div>
        <div className="hidden rounded-2xl border border-emerald-100 bg-white/80 px-4 py-3 text-xs text-naatal-muted shadow-soft sm:block">
          <p className="font-semibold text-naatal-green-dark">Sans intelligence artificielle</p>
          <p className="mt-1 max-w-[230px] leading-relaxed">
            Identification manuelle à partir du catalogue botanique interne.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-naatal-green">
                <Leaf size={19} />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Identification botanique</h2>
                <p className="text-xs text-slate-500">Sélectionnez une espèce du catalogue ou proposez-en une nouvelle.</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Espèce du catalogue" className="sm:col-span-2">
                <div className="relative">
                  <select
                    className="input-field appearance-none pr-10"
                    value={form.espece_id}
                    onChange={(event) => handleSpeciesChange(event.target.value)}
                    disabled={speciesLoading}
                  >
                    <option value="">{speciesLoading ? 'Chargement du catalogue...' : '— Proposer une nouvelle espèce —'}</option>
                    <option value="__new__">➕ Nouvelle espèce non référencée</option>
                    {species.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nom_commun}{item.nom_scientifique ? ` — ${item.nom_scientifique}` : ''}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
                {selectedSpecies && (
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {selectedSpecies.famille_botanique || 'Famille non renseignée'} · {PLANT_CATEGORY_LABELS[selectedSpecies.categorie] || selectedSpecies.categorie}
                  </p>
                )}
              </Field>

              {isNewSpecies ? (
                <>
                  <Field label="Nom commun" required>
                    <input
                      className="input-field"
                      value={form.nom_commun}
                      onChange={(event) => update('nom_commun', event.target.value)}
                      placeholder="Ex. Baobab, Manguier, Neem..."
                      maxLength={150}
                      required
                    />
                  </Field>
                  <Field label="Nom scientifique" hint="Si connu">
                    <input
                      className="input-field"
                      value={form.nom_scientifique}
                      onChange={(event) => update('nom_scientifique', event.target.value)}
                      placeholder="Ex. Adansonia digitata"
                      maxLength={200}
                    />
                  </Field>
                  <Field label="Famille botanique" hint="Si connue">
                    <input
                      className="input-field"
                      value={form.famille_botanique}
                      onChange={(event) => update('famille_botanique', event.target.value)}
                      placeholder="Ex. Malvaceae"
                      maxLength={150}
                    />
                  </Field>
                  <Field label="Catégorie">
                    <select
                      className="input-field"
                      value={form.categorie}
                      onChange={(event) => update('categorie', event.target.value)}
                    >
                      {Object.entries(PLANT_CATEGORY_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </Field>
                </>
              ) : (
                <div className="sm:col-span-2 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg font-bold text-slate-900">{form.nom_commun || selectedSpecies?.nom_commun}</span>
                    <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-naatal-green">
                      {PLANT_CATEGORY_LABELS[form.categorie] || form.categorie}
                    </span>
                  </div>
                  <p className="mt-1 italic text-slate-500">{form.nom_scientifique || 'Nom scientifique non renseigné'}</p>
                  <p className="mt-1 text-xs text-slate-500">{form.famille_botanique || 'Famille botanique non renseignée'}</p>
                </div>
              )}

              <Field label="Description / caractéristiques" className="sm:col-span-2">
                <textarea
                  className="input-field min-h-[100px] resize-y"
                  value={form.description}
                  onChange={(event) => update('description', event.target.value)}
                  placeholder="Décrivez la plante, son aspect, son environnement..."
                  maxLength={3000}
                />
              </Field>
            </div>
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-naatal-green">
                <MapPin size={19} />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Localisation et état</h2>
                <p className="text-xs text-slate-500">Ces informations permettent de cartographier et suivre la plante.</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date de plantation ou d’observation">
                <div className="relative">
                  <input
                    type="date"
                    className="input-field"
                    value={form.date_plantation}
                    onChange={(event) => update('date_plantation', event.target.value)}
                  />
                </div>
              </Field>
              <Field label="État initial">
                <select
                  className="input-field"
                  value={form.statut_vie}
                  onChange={(event) => update('statut_vie', event.target.value)}
                >
                  {Object.entries(PLANT_LIFE_LABELS)
                    .filter(([value]) => !['supprime'].includes(value))
                    .map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                </select>
              </Field>
              <Field label="Quartier" required>
                <input
                  className="input-field"
                  value={form.quartier}
                  onChange={(event) => update('quartier', event.target.value)}
                  placeholder="Ex. Plateau, Médina, Parcelles Assainies..."
                  maxLength={150}
                  required
                />
              </Field>
              <Field label="Adresse / lieu-dit">
                <input
                  className="input-field"
                  value={form.adresse}
                  onChange={(event) => update('adresse', event.target.value)}
                  placeholder="Ex. Avenue Bourguiba, près du parc..."
                  maxLength={255}
                />
              </Field>
              <div className="sm:col-span-2">
                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">Coordonnées GPS</p>
                    <p className="mt-1">
                      {coord
                        ? `${coord[0].toFixed(5)}, ${coord[1].toFixed(5)}`
                        : 'Facultatives — utilisez la position de votre appareil ou laissez vide.'}
                    </p>
                  </div>
                  <button type="button" onClick={locate} disabled={locating} className="btn-secondary !py-2 text-xs">
                    <LocateFixed size={14} /> {locating ? 'Localisation...' : coord ? 'Position enregistrée' : 'Utiliser ma position'}
                  </button>
                </div>
              </div>
              <Field label="Hauteur (m)" hint="Facultatif">
                <input
                  type="number"
                  min="0"
                  max="200"
                  step="0.1"
                  className="input-field"
                  value={form.hauteur}
                  onChange={(event) => update('hauteur', event.target.value)}
                  placeholder="Ex. 2.5"
                />
              </Field>
              <Field label="Diamètre du tronc (cm)" hint="Facultatif">
                <input
                  type="number"
                  min="0"
                  max="10000"
                  step="1"
                  className="input-field"
                  value={form.diametre_tronc}
                  onChange={(event) => update('diametre_tronc', event.target.value)}
                  placeholder="Ex. 35"
                />
              </Field>
              <Field label="Informations complémentaires" className="sm:col-span-2">
                <textarea
                  className="input-field min-h-[80px] resize-y"
                  value={form.notes}
                  onChange={(event) => update('notes', event.target.value)}
                  placeholder="Contexte, personnes impliquées, remarques..."
                  maxLength={3000}
                />
              </Field>
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="surface-card p-5">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-naatal-green">
                <Camera size={19} />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">Photographie</h2>
                <p className="text-xs text-slate-500">Photo actuelle de la plante</p>
              </div>
            </div>
            <label className="block cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 transition hover:border-naatal-green/50">
              {photoPreview ? (
                <img src={photoPreview} alt="Aperçu de la plante" className="h-52 w-full object-cover" />
              ) : (
                <div className="flex h-52 flex-col items-center justify-center gap-2 px-4 text-center text-slate-500">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-naatal-green shadow-sm">
                    <Upload size={20} />
                  </span>
                  <span className="text-sm font-semibold text-slate-700">Ajouter une photo</span>
                  <span className="text-[11px]">JPEG, PNG, WEBP ou GIF · 5 Mo max.</span>
                </div>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(event) => handlePhoto(event.target.files?.[0] || null)}
              />
            </label>
            {uploading && <p className="mt-2 text-xs font-medium text-naatal-green">Téléversement en cours...</p>}
            {form.photo_url && !uploading && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 size={14} /> Photo prête
              </p>
            )}
          </section>

          <section className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-soft">
            <p className="flex items-center gap-2 text-sm font-bold text-naatal-green-dark">
              <Sparkles size={16} /> Ce qui se passe ensuite
            </p>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600">
              <li><strong className="text-slate-800">1.</strong> Un identifiant permanent NTD-… est généré sans doublon.</li>
              <li><strong className="text-slate-800">2.</strong> Un QR code unique est créé et enregistré dans la base.</li>
              <li><strong className="text-slate-800">3.</strong> Un administrateur valide la fiche avant publication.</li>
              <li><strong className="text-slate-800">4.</strong> Les citoyens peuvent scanner le QR code et déclarer des interventions.</li>
            </ol>
          </section>

          <button type="submit" disabled={submitting || uploading} className="btn-primary w-full !py-3">
            {submitting ? <Save size={17} className="animate-spin" /> : <Save size={17} />}
            {submitting ? 'Enregistrement...' : 'Enregistrer la plante'}
          </button>
          <p className="text-center text-[11px] leading-relaxed text-slate-500">
            En enregistrant, vous confirmez l’exactitude des informations fournies. Les points de plantation
            sont attribués après validation administrative.
          </p>
        </aside>
      </form>
    </div>
  );
};

export default NouvellePlante;
