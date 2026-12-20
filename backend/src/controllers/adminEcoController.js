const { getPool } = require('../config/db');
const {
  GreenRewardsError,
  generateId,
  getRewardsConfig,
  CHALLENGE_TYPES,
  CHALLENGE_STATUTS
} = require('../utils/greenRewards');

const parseInteger = (value, field, { min = 0, max = 1000000, required = false } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) throw new GreenRewardsError(`${field} est requis`, 400);
    return null;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new GreenRewardsError(`${field} doit être un entier entre ${min} et ${max}`, 400);
  }
  return parsed;
};

const parseDate = (value, field, { required = false } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) throw new GreenRewardsError(`${field} est requis`, 400);
    return null;
  }
  const text = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new GreenRewardsError(`${field} doit être au format AAAA-MM-JJ`, 400);
  }
  const parsed = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== text) {
    throw new GreenRewardsError(`${field} invalide`, 400);
  }
  return text;
};

/**
 * Statistiques globales du module Green Rewards (admin).
 */
async function getAdminStats(req, res) {
  const connection = await getPool().getConnection();

  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Droits insuffisants' });
    }
    const [[citoyens]] = await connection.query(
      "SELECT COUNT(*) AS total FROM utilisateurs WHERE role = 'utilisateur' AND actif = 1"
    );
    const [[arbres]] = await connection.query('SELECT COUNT(*) AS total FROM arbres');
    const [[interventionsValidees]] = await connection.query(
      "SELECT COUNT(*) AS total FROM tree_interventions WHERE statut = 'valide'"
    );
    const [[interventionsEnAttente]] = await connection.query(
      "SELECT COUNT(*) AS total FROM tree_interventions WHERE statut = 'en_attente'"
    );
    const [[points]] = await connection.query(
      `SELECT COALESCE(SUM(total_gagne), 0) AS distribues,
              COALESCE(SUM(total_depense), 0) AS depenses,
              COALESCE(SUM(solde_points), 0) AS circulation
         FROM eco_wallets`
    );
    const [[partenairesActifs]] = await connection.query(
      'SELECT COUNT(*) AS total FROM partners WHERE actif = 1'
    );
    const [[transactions]] = await connection.query(
      'SELECT COUNT(*) AS total FROM eco_transactions'
    );
    const [[defisActifs]] = await connection.query(
      "SELECT COUNT(*) AS total FROM eco_challenges WHERE statut = 'actif'"
    );
    const [[defisTermines]] = await connection.query(
      "SELECT COUNT(*) AS total FROM eco_challenges WHERE statut = 'termine'"
    );

    const [topCitoyens] = await connection.query(
      `SELECT u.email, u.nom, u.telephone, ew.solde_points, ew.total_gagne, ew.total_depense
         FROM utilisateurs u
         JOIN eco_wallets ew ON u.email = ew.utilisateur_email
        WHERE u.role = 'utilisateur' AND u.actif = 1
        ORDER BY ew.total_gagne DESC, ew.solde_points DESC
        LIMIT 10`
    );

    const [topArbres] = await connection.query(
      `SELECT a.id, a.espece, a.quartier, COUNT(ti.id) AS contributions,
              COALESCE(SUM(ti.points_accordes), 0) AS total_points
         FROM arbres a
         LEFT JOIN tree_interventions ti ON ti.arbre_id = a.id AND ti.statut = 'valide'
        GROUP BY a.id, a.espece, a.quartier
        ORDER BY contributions DESC, a.id ASC
        LIMIT 10`
    );

    const [recentTransactions] = await connection.query(
      `SELECT ti.id, ti.type_intervention, ti.points_accordes, ti.date_intervention,
              ti.statut, u.nom AS utilisateur_nom, a.espece, a.quartier
         FROM tree_interventions ti
         JOIN utilisateurs u ON u.email = ti.utilisateur_email
         JOIN arbres a ON a.id = ti.arbre_id
        ORDER BY ti.created_at DESC
        LIMIT 10`
    );

    const [partnerDetails] = await connection.query(
      `SELECT p.id, p.nom, p.type, p.actif, p.solde_redemption,
              COUNT(pq.id) AS qr_codes_count
         FROM partners p
         LEFT JOIN partner_qrcodes pq ON p.id = pq.partner_id AND pq.actif = 1
        GROUP BY p.id, p.nom, p.type, p.actif, p.solde_redemption`
    );

    return res.json({
      success: true,
      data: {
        statistiques: {
          total_citoyens: Number(citoyens.total),
          total_arbres: Number(arbres.total),
          total_interventions_validees: Number(interventionsValidees.total),
          total_interventions_en_attente: Number(interventionsEnAttente.total),
          total_points_distribues: Number(points.distribues),
          total_points_depenses: Number(points.depenses),
          total_points_actuels: Number(points.circulation),
          total_partenaires_actifs: Number(partenairesActifs.total),
          volume_transactions: Number(transactions.total),
          defis_actifs: Number(defisActifs.total),
          defis_termines: Number(defisTermines.total)
        },
        top_citoyens: topCitoyens,
        top_arbres: topArbres,
        transactions_recentes: recentTransactions,
        partenaires_details: partnerDetails
      }
    });
  } catch (error) {
    console.error('Erreur stats admin:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Créer un défi écologique (admin).
 */
async function createEcoChallenge(req, res) {
  const connection = await getPool().getConnection();
  const { titre, description, type, objectif, unite, date_debut, date_fin, quartier } =
    req.body || {};

  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      throw new GreenRewardsError('Droits insuffisants pour gérer les défis', 403);
    }
    const safeTitre = typeof titre === 'string' ? titre.trim() : '';
    if (safeTitre.length < 2 || safeTitre.length > 255) {
      throw new GreenRewardsError('Le titre du défi doit contenir entre 2 et 255 caractères', 400);
    }
    if (!CHALLENGE_TYPES.includes(type)) {
      throw new GreenRewardsError('Type de défi invalide', 400);
    }
    const safeObjectif = parseInteger(objectif, 'Objectif', { min: 1, required: true });
    const safeDateDebut = parseDate(date_debut, 'Date de début', { required: true });
    const safeDateFin = parseDate(date_fin, 'Date de fin');
    if (safeDateFin && safeDateFin < safeDateDebut) {
      throw new GreenRewardsError('La date de fin doit être postérieure à la date de début', 400);
    }
    const safeUnite = String(unite || 'interventions').trim().slice(0, 50) || 'interventions';
    const safeQuartier = quartier ? String(quartier).trim().slice(0, 150) : null;

    const challengeId = generateId('CHAL', 3);
    await connection.query(
      `INSERT INTO eco_challenges
         (id, titre, description, type, objectif, unite, date_debut, date_fin, quartier, statut)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'actif')`,
      [
        challengeId,
        safeTitre,
        description ? String(description).trim().slice(0, 2000) : '',
        type,
        safeObjectif,
        safeUnite,
        safeDateDebut,
        safeDateFin,
        safeQuartier
      ]
    );

    const [rows] = await connection.query(
      'SELECT * FROM eco_challenges WHERE id = ? LIMIT 1',
      [challengeId]
    );

    return res.status(201).json({
      success: true,
      message: 'Défi créé avec succès',
      data: rows[0]
    });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur création défi:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Mettre à jour un défi (admin).
 */
async function updateEcoChallenge(req, res) {
  const connection = await getPool().getConnection();
  const { challenge_id } = req.params;
  const { titre, description, type, objectif, unite, date_debut, date_fin, quartier, statut } =
    req.body || {};

  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      throw new GreenRewardsError('Droits insuffisants pour gérer les défis', 403);
    }
    const [challenge] = await connection.query(
      'SELECT * FROM eco_challenges WHERE id = ? LIMIT 1',
      [challenge_id]
    );
    if (challenge.length === 0) {
      return res.status(404).json({ success: false, message: 'Défi introuvable' });
    }

    const updateData = {};
    if (titre !== undefined) {
      const safeTitre = String(titre).trim();
      if (safeTitre.length < 2 || safeTitre.length > 255) {
        throw new GreenRewardsError('Le titre du défi doit contenir entre 2 et 255 caractères', 400);
      }
      updateData.titre = safeTitre;
    }
    if (description !== undefined) {
      updateData.description = String(description || '').trim().slice(0, 2000);
    }
    if (type !== undefined) {
      if (!CHALLENGE_TYPES.includes(type)) {
        throw new GreenRewardsError('Type de défi invalide', 400);
      }
      updateData.type = type;
    }
    if (objectif !== undefined) {
      updateData.objectif = parseInteger(objectif, 'Objectif', { min: 1, required: true });
    }
    if (unite !== undefined) {
      updateData.unite = String(unite || 'interventions').trim().slice(0, 50) || 'interventions';
    }
    if (date_debut !== undefined) {
      updateData.date_debut = parseDate(date_debut, 'Date de début', { required: true });
    }
    if (date_fin !== undefined) {
      updateData.date_fin = parseDate(date_fin, 'Date de fin');
    }
    if (quartier !== undefined) {
      updateData.quartier = quartier ? String(quartier).trim().slice(0, 150) : null;
    }
    if (statut !== undefined) {
      if (!CHALLENGE_STATUTS.includes(statut)) {
        throw new GreenRewardsError('Statut de défi invalide', 400);
      }
      updateData.statut = statut;
    }

    if (Object.keys(updateData).length === 0) {
      throw new GreenRewardsError('Aucune modification fournie', 400);
    }

    const start = updateData.date_debut || challenge[0].date_debut;
    const end = updateData.date_fin !== undefined ? updateData.date_fin : challenge[0].date_fin;
    if (start && end && String(end) < String(start)) {
      throw new GreenRewardsError('La date de fin doit être postérieure à la date de début', 400);
    }

    await connection.query('UPDATE eco_challenges SET ? WHERE id = ?', [updateData, challenge_id]);

    const [rows] = await connection.query(
      'SELECT * FROM eco_challenges WHERE id = ? LIMIT 1',
      [challenge_id]
    );

    return res.json({
      success: true,
      message: 'Défi mis à jour avec succès',
      data: rows[0]
    });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur mise à jour défi:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Obtenir tous les défis (admin).
 */
async function getAllEcoChallenges(req, res) {
  const connection = await getPool().getConnection();

  try {
    const [challenges] = await connection.query(
      'SELECT * FROM eco_challenges ORDER BY date_debut DESC, titre ASC'
    );
    return res.json({ success: true, data: challenges });
  } catch (error) {
    console.error('Erreur récupération défis:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Lire le barème de récompenses (accessible à tout utilisateur authentifié).
 */
async function getEcoRewards(req, res) {
  const connection = await getPool().getConnection();

  try {
    const rewards = await getRewardsConfig(connection);
    return res.json({ success: true, data: rewards });
  } catch (error) {
    console.error('Erreur lecture barème:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Mettre à jour le barème de récompenses (admin).
 */
async function updateEcoRewards(req, res) {
  const connection = await getPool().getConnection();
  const {
    arroser_arbre,
    entretenir_arbre,
    reboisement,
    nettoyage_collectif,
    plantation_arbre,
    compost_sol,
    protection_arbre,
    signalement_alerte,
    autre_action,
    conversion_points_fcfa,
    plafond_points_transaction,
    pourcentage_max_reduction
  } = req.body || {};

  try {
    const { user } = req;
    if (!['super_admin', 'administrateur'].includes(user.role)) {
      throw new GreenRewardsError(
        'Droits insuffisants pour modifier le barème de récompenses',
        403
      );
    }

    const updateData = {};
    const integerFields = [
      ['arroser_arbre', arroser_arbre],
      ['entretenir_arbre', entretenir_arbre],
      ['reboisement', reboisement],
      ['nettoyage_collectif', nettoyage_collectif],
      ['plantation_arbre', plantation_arbre],
      ['compost_sol', compost_sol],
      ['protection_arbre', protection_arbre],
      ['signalement_alerte', signalement_alerte],
      ['autre_action', autre_action]
    ];
    for (const [field, value] of integerFields) {
      if (value !== undefined) {
        updateData[field] = parseInteger(value, field, { min: 0, max: 100000, required: true });
      }
    }
    if (conversion_points_fcfa !== undefined) {
      const rate = Number(conversion_points_fcfa);
      if (!Number.isFinite(rate) || rate <= 0 || rate > 100000) {
        throw new GreenRewardsError(
          'Le taux de conversion doit être un nombre positif inférieur à 100000',
          400
        );
      }
      updateData.conversion_points_fcfa = Math.round(rate * 100) / 100;
    }
    if (plafond_points_transaction !== undefined) {
      updateData.plafond_points_transaction = parseInteger(
        plafond_points_transaction,
        'Plafond de points par transaction',
        { min: 0, max: 10000000, required: true }
      );
    }
    if (pourcentage_max_reduction !== undefined) {
      const percentage = Number(pourcentage_max_reduction);
      if (!Number.isFinite(percentage) || percentage < 1 || percentage > 100) {
        throw new GreenRewardsError(
          'Le pourcentage maximal de réduction doit être compris entre 1 et 100',
          400
        );
      }
      updateData.pourcentage_max_reduction = Math.round(percentage * 100) / 100;
    }

    if (Object.keys(updateData).length === 0) {
      throw new GreenRewardsError('Aucune valeur du barème fournie', 400);
    }

    updateData.modifie_par = user.email;
    await connection.query('INSERT IGNORE INTO eco_rewards (id) VALUES (1)');
    await connection.query('UPDATE eco_rewards SET ? WHERE id = 1', [updateData]);

    const updatedRewards = await getRewardsConfig(connection);
    return res.json({
      success: true,
      message: 'Barème de récompenses mis à jour avec succès',
      data: updatedRewards
    });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur mise à jour barème:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

module.exports = {
  getAdminStats,
  createEcoChallenge,
  updateEcoChallenge,
  getAllEcoChallenges,
  getEcoRewards,
  updateEcoRewards
};
