import axios from 'axios';

export const uploadPlantImage = async (file) => {
  if (!file) return null;
  const formData = new FormData();
  formData.append('file', file);
  const response = await axios.post('/api/plants/uploads', formData);
  return response.data?.data || null;
};

export const formatDateTimeFr = (value, fallback = '—') => {
  if (!value) return fallback;
  const normalized =
    typeof value === 'string' && value.includes(' ') && !value.includes('T')
      ? value.replace(' ', 'T')
      : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

export const formatDateTimeLongFr = (value, fallback = '—') => {
  if (!value) return fallback;
  const normalized =
    typeof value === 'string' && value.includes(' ') && !value.includes('T')
      ? value.replace(' ', 'T')
      : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const PLANT_CATEGORY_LABELS = {
  arbre: 'Arbre',
  arbuste: 'Arbuste',
  plante_ornementale: 'Plante ornementale',
  plante_fruitiere: 'Plante fruitière',
  plante_medicinale: 'Plante médicinale',
  autre: 'Autre'
};

export const PLANT_LIFE_LABELS = {
  jeune_pousse: 'Jeune pousse',
  en_croissance: 'En croissance',
  adulte: 'Adulte',
  malade: 'Malade',
  degrade: 'Dégradé',
  mort: 'Mort',
  deplace: 'Déplacé',
  supprime: 'Supprimé'
};

export const PLANT_PUBLICATION_LABELS = {
  en_attente: 'En attente de validation',
  publie: 'Publié',
  refuse: 'Refusé',
  archive: 'Archivé'
};

export const INTERVENTION_LABELS = {
  arroser: 'Arroser la plante',
  entretien: 'Entretenir / nettoyer',
  plantation: 'Participer à la plantation',
  compost: 'Ajouter du compost / améliorer le sol',
  protection: 'Protéger contre les dégradations',
  signalement: 'Signaler une maladie ou détérioration',
  reboisement: 'Campagne de reboisement',
  nettoyage: 'Nettoyage de l’environnement',
  autre: 'Autre action écologique'
};

export const INTERVENTION_STATUS_LABELS = {
  en_attente: 'En attente',
  valide: 'Validée',
  refuse: 'Rejetée'
};
