const crypto = require('crypto');

// Valeurs par défaut du barème (utilisées si la ligne de configuration est absente).
const REWARD_DEFAULTS = {
  arroser_arbre: 10,
  entretenir_arbre: 15,
  reboisement: 30,
  nettoyage_collectif: 20,
  plantation_arbre: 40,
  compost_sol: 20,
  protection_arbre: 15,
  signalement_alerte: 5,
  autre_action: 10,
  conversion_points_fcfa: 1,
  plafond_points_transaction: 0,
  pourcentage_max_reduction: 100
};

// Types d'interventions citoyennes acceptés par le module Green Rewards.
const INTERVENTION_TYPES = {
  arroser: { label: 'Arrosage', rewardKey: 'arroser_arbre' },
  entretien: { label: 'Entretien', rewardKey: 'entretenir_arbre' },
  reboisement: { label: 'Reboisement', rewardKey: 'reboisement' },
  nettoyage: { label: 'Nettoyage collectif', rewardKey: 'nettoyage_collectif' },
  plantation: { label: 'Participation à la plantation', rewardKey: 'plantation_arbre' },
  compost: { label: 'Compost / amélioration du sol', rewardKey: 'compost_sol' },
  protection: { label: 'Protection de la plante', rewardKey: 'protection_arbre' },
  signalement: { label: 'Signalement maladie / dégradation', rewardKey: 'signalement_alerte' },
  autre: { label: 'Autre action écologique', rewardKey: 'autre_action' }
};

const PLANT_CATEGORIES = [
  'arbre',
  'arbuste',
  'plante_ornementale',
  'plante_fruitiere',
  'plante_medicinale',
  'autre'
];

const PLANT_LIFE_STATUSES = [
  'jeune_pousse',
  'en_croissance',
  'adulte',
  'malade',
  'degrade',
  'mort',
  'deplace',
  'supprime'
];

const PLANT_PUBLICATION_STATUSES = ['en_attente', 'publie', 'refuse', 'archive'];

const INTERVENTION_STATUTS = ['en_attente', 'valide', 'refuse'];

const PARTNER_TYPES = ['transport', 'boutique', 'restaurant', 'commerce', 'service'];

const CHALLENGE_TYPES = ['individuel', 'collectif'];
const CHALLENGE_STATUTS = ['actif', 'termine', 'annule'];

class GreenRewardsError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'GreenRewardsError';
    this.statusCode = statusCode;
  }
}

const generateId = (prefix, bytes = 4) =>
  `${prefix}-${Date.now()}-${crypto.randomBytes(bytes).toString('hex').toUpperCase()}`;

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

// Retourne le barème courant avec des valeurs par défaut cohérentes.
const getRewardsConfig = async (db) => {
  const [rows] = await db.query('SELECT * FROM eco_rewards WHERE id = 1 LIMIT 1');
  const row = rows[0] || {};
  return {
    arroser_arbre: toNumber(row.arroser_arbre, REWARD_DEFAULTS.arroser_arbre),
    entretenir_arbre: toNumber(row.entretenir_arbre, REWARD_DEFAULTS.entretenir_arbre),
    reboisement: toNumber(row.reboisement, REWARD_DEFAULTS.reboisement),
    nettoyage_collectif: toNumber(row.nettoyage_collectif, REWARD_DEFAULTS.nettoyage_collectif),
    plantation_arbre: toNumber(row.plantation_arbre, REWARD_DEFAULTS.plantation_arbre),
    compost_sol: toNumber(row.compost_sol, REWARD_DEFAULTS.compost_sol),
    protection_arbre: toNumber(row.protection_arbre, REWARD_DEFAULTS.protection_arbre),
    signalement_alerte: toNumber(row.signalement_alerte, REWARD_DEFAULTS.signalement_alerte),
    autre_action: toNumber(row.autre_action, REWARD_DEFAULTS.autre_action),
    conversion_points_fcfa: toNumber(
      row.conversion_points_fcfa,
      REWARD_DEFAULTS.conversion_points_fcfa
    ),
    plafond_points_transaction: Math.max(
      0,
      Math.floor(toNumber(row.plafond_points_transaction, REWARD_DEFAULTS.plafond_points_transaction))
    ),
    pourcentage_max_reduction: Math.min(
      100,
      Math.max(
        1,
        toNumber(row.pourcentage_max_reduction, REWARD_DEFAULTS.pourcentage_max_reduction)
      )
    ),
    modifie_par: row.modifie_par || null,
    updated_at: row.updated_at || null
  };
};

/**
 * Calcule la réduction optimale en points pour un achat, côté serveur.
 * Le débit ne dépasse jamais : le solde, la valeur de l'achat, le plafond
 * de points par transaction et le pourcentage maximal de l'achat couvert.
 */
const computeRedemptionQuote = ({ montantAchat, soldePoints, config }) => {
  const amount = roundFcfa(montantAchat);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new GreenRewardsError("Le montant de l'achat doit être supérieur à 0", 400);
  }

  const rate = toNumber(config?.conversion_points_fcfa, REWARD_DEFAULTS.conversion_points_fcfa);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new GreenRewardsError('Taux de conversion invalide', 500);
  }

  const solde = Math.max(0, Math.floor(toNumber(soldePoints, 0)));
  const pourcentageMax = Math.min(
    100,
    Math.max(1, toNumber(config?.pourcentage_max_reduction, REWARD_DEFAULTS.pourcentage_max_reduction))
  );
  const plafond = Math.max(
    0,
    Math.floor(toNumber(config?.plafond_points_transaction, REWARD_DEFAULTS.plafond_points_transaction))
  );

  // Nombre maximal de points utilisables pour ne pas dépasser le montant de l'achat.
  const pointsMaxMontant = Math.floor((amount / rate) + 1e-9);
  // Nombre maximal de points correspondant au pourcentage maximal couvert.
  const pointsMaxPourcentage = Math.floor(
    ((amount * (pourcentageMax / 100)) / rate) + 1e-9
  );

  const pointsLimitesParMontant = Math.min(solde, pointsMaxMontant);
  const pointsLimitesParPourcentage = Math.min(pointsLimitesParMontant, pointsMaxPourcentage);
  const pointsLimitesParPlafond =
    plafond > 0 ? Math.min(pointsLimitesParPourcentage, plafond) : pointsLimitesParPourcentage;

  const pointsUtilisables = Math.max(0, pointsLimitesParPlafond);
  let reductionFcfa = roundFcfa(pointsUtilisables * rate);
  if (reductionFcfa > amount) reductionFcfa = amount;

  const resteAPayer = Math.max(0, roundFcfa(amount - reductionFcfa));
  const pointsApres = Math.max(0, solde - pointsUtilisables);

  const limitesAtteintes = [];
  if (solde > 0) {
    if (plafond > 0 && solde > plafond && pointsUtilisables === plafond) {
      limitesAtteintes.push('plafond_points_transaction');
    }
    if (
      pourcentageMax < 100 &&
      pointsLimitesParMontant > pointsMaxPourcentage &&
      pointsUtilisables === pointsMaxPourcentage
    ) {
      limitesAtteintes.push('pourcentage_max_reduction');
    }
    if (solde > pointsMaxMontant && pointsUtilisables === pointsMaxMontant) {
      limitesAtteintes.push('montant_achat');
    }
  }

  return {
    montant_achat: amount,
    solde_disponible: solde,
    taux_conversion: rate,
    plafond_points_transaction: plafond,
    pourcentage_max_reduction: pourcentageMax,
    points_max_par_montant: pointsMaxMontant,
    points_max_par_pourcentage: pointsMaxPourcentage,
    points_limites_par_montant: pointsLimitesParMontant,
    points_limites_par_pourcentage: pointsLimitesParPourcentage,
    points_utilisables: pointsUtilisables,
    reduction_fcfa: reductionFcfa,
    reste_a_payer: resteAPayer,
    points_apres: pointsApres,
    limites_atteintes: limitesAtteintes
  };
};

const getInterventionReward = (config, type) => {
  const definition = INTERVENTION_TYPES[type];
  if (!definition) return null;
  return toNumber(config?.[definition.rewardKey], REWARD_DEFAULTS[definition.rewardKey]);
};

// Crée le portefeuille s'il n'existe pas et retourne la ligne à jour.
const ensureWallet = async (db, email) => {
  await db.query(
    `INSERT IGNORE INTO eco_wallets (utilisateur_email, solde_points, total_gagne, total_depense)
     VALUES (?, 0, 0, 0)`,
    [email]
  );
  const [rows] = await db.query(
    'SELECT * FROM eco_wallets WHERE utilisateur_email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
};

const assertPositivePoints = (points, field = 'Nombre de points') => {
  const parsed = typeof points === 'number' ? points : Number(String(points ?? '').trim());
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 1000000) {
    throw new GreenRewardsError(`${field} doit être un entier positif`, 400);
  }
  return parsed;
};

// Crédite des points au portefeuille et journalise la transaction.
// À appeler dans une transaction SQL si l'appelant a déjà ouvert une connexion.
const creditWallet = async (db, { email, points, raison, referenceId = null }) => {
  const amount = assertPositivePoints(points);
  await ensureWallet(db, email);

  await db.query(
    `UPDATE eco_wallets
        SET solde_points = solde_points + ?,
            total_gagne = total_gagne + ?,
            dernier_credits = CURDATE()
      WHERE utilisateur_email = ?`,
    [amount, amount, email]
  );

  const transactionId = generateId('TXN');
  await db.query(
    `INSERT INTO eco_transactions (id, utilisateur_email, type, montant, raison, reference_id)
     VALUES (?, ?, 'credit', ?, ?, ?)`,
    [transactionId, email, amount, String(raison || 'Crédit de points').slice(0, 255), referenceId]
  );

  return transactionId;
};

// Débite des points de manière atomique. Retourne null si le solde est insuffisant.
const debitWallet = async (db, { email, points, raison, referenceId = null }) => {
  const amount = assertPositivePoints(points);
  await ensureWallet(db, email);

  const [result] = await db.query(
    `UPDATE eco_wallets
        SET solde_points = solde_points - ?,
            total_depense = total_depense + ?
      WHERE utilisateur_email = ? AND solde_points >= ?`,
    [amount, amount, email, amount]
  );

  if (!result.affectedRows) {
    return null;
  }

  const transactionId = generateId('TXN');
  await db.query(
    `INSERT INTO eco_transactions (id, utilisateur_email, type, montant, raison, reference_id)
     VALUES (?, ?, 'debit', ?, ?, ?)`,
    [transactionId, email, amount, String(raison || 'Dépense de points').slice(0, 255), referenceId]
  );

  return transactionId;
};

const roundFcfa = (value) => Math.round(toNumber(value) * 100) / 100;

module.exports = {
  REWARD_DEFAULTS,
  INTERVENTION_TYPES,
  INTERVENTION_STATUTS,
  PLANT_CATEGORIES,
  PLANT_LIFE_STATUSES,
  PLANT_PUBLICATION_STATUSES,
  PARTNER_TYPES,
  CHALLENGE_TYPES,
  CHALLENGE_STATUTS,
  GreenRewardsError,
  generateId,
  toNumber,
  getRewardsConfig,
  computeRedemptionQuote,
  getInterventionReward,
  ensureWallet,
  assertPositivePoints,
  creditWallet,
  debitWallet,
  roundFcfa
};
