const { getPool } = require('../config/db');
const {
  INTERVENTION_TYPES,
  GreenRewardsError,
  generateId,
  getRewardsConfig,
  getInterventionReward,
  ensureWallet,
  creditWallet
} = require('../utils/greenRewards');
const { awardEligibleBadges } = require('../utils/greenChallenges');

const clampPagination = (page, limit) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  return { page: safePage, limit: safeLimit, offset: (safePage - 1) * safeLimit };
};

const INTERVENTION_SELECT = `
  SELECT ti.*, u.nom AS utilisateur_nom, u.telephone AS utilisateur_telephone,
         a.espece, a.quartier, a.site, a.coord AS arbre_coord
    FROM tree_interventions ti
    JOIN utilisateurs u ON u.email = ti.utilisateur_email
    JOIN arbres a ON a.id = ti.arbre_id
`;

/**
 * Déclarer une intervention citoyenne (arrosage, entretien, reboisement, nettoyage).
 * Les points sont calculés depuis le barème mais crédités uniquement après validation.
 */
async function createTreeIntervention(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const { arbre_id, type_intervention, coord_gps, photo_proof_url } = req.body || {};

  try {
    const arbreId = typeof arbre_id === 'string' ? arbre_id.trim() : '';
    const type = typeof type_intervention === 'string' ? type_intervention.trim().toLowerCase() : '';

    if (!arbreId || !type) {
      throw new GreenRewardsError("Identifiant de l'arbre et type d'intervention requis", 400);
    }
    if (!INTERVENTION_TYPES[type]) {
      throw new GreenRewardsError(
        `Type d'intervention invalide. Valeurs acceptées : ${Object.keys(INTERVENTION_TYPES).join(', ')}`,
        400
      );
    }

    await connection.beginTransaction();

    const [arbres] = await connection.query(
      'SELECT id, espece, quartier, coord FROM arbres WHERE id = ? LIMIT 1 FOR UPDATE',
      [arbreId]
    );
    if (arbres.length === 0) {
      throw new GreenRewardsError('Arbre introuvable', 404);
    }
    const arbre = arbres[0];

    // Une seule intervention en attente par arbre et par citoyen.
    const [pending] = await connection.query(
      `SELECT id FROM tree_interventions
        WHERE utilisateur_email = ? AND arbre_id = ? AND statut = 'en_attente'
        LIMIT 1`,
      [user.email, arbreId]
    );
    if (pending.length > 0) {
      throw new GreenRewardsError(
        'Vous avez déjà une intervention en attente de validation pour cet arbre.',
        409
      );
    }

    // Pas deux fois la même intervention sur le même arbre dans les 24 heures.
    const [recent] = await connection.query(
      `SELECT id FROM tree_interventions
        WHERE utilisateur_email = ? AND arbre_id = ? AND type_intervention = ?
          AND statut = 'valide' AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
        LIMIT 1`,
      [user.email, arbreId, type]
    );
    if (recent.length > 0) {
      throw new GreenRewardsError(
        'Cette intervention a déjà été validée pour cet arbre il y a moins de 24 heures.',
        409
      );
    }

    const config = await getRewardsConfig(connection);
    const points = getInterventionReward(config, type);
    const definition = INTERVENTION_TYPES[type];
    const interventionId = generateId('INT');

    const now = new Date();
    const dateIntervention = now.toISOString().slice(0, 10);
    const heureIntervention = now.toTimeString().slice(0, 8);

    await connection.query(
      `INSERT INTO tree_interventions
         (id, utilisateur_email, arbre_id, type_intervention, points_accordes,
          date_intervention, heure_intervention, coord_gps, photo_proof_url, statut, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'en_attente', NOW())`,
      [
        interventionId,
        user.email,
        arbreId,
        type,
        points,
        dateIntervention,
        heureIntervention,
        coord_gps ? JSON.stringify(coord_gps) : null,
        photo_proof_url || null
      ]
    );

    // Le portefeuille existe dès la première déclaration (solde inchangé).
    await ensureWallet(connection, user.email);

    await connection.commit();

    const [rows] = await connection.query(
      `${INTERVENTION_SELECT} WHERE ti.id = ? LIMIT 1`,
      [interventionId]
    );
    const intervention = rows[0];

    return res.status(201).json({
      success: true,
      message: `Intervention « ${definition.label} » déclarée. ${points} points seront crédités après validation par un agent.`,
      data: intervention,
      intervention,
      points_potentiels: points,
      points_creditesses: 0,
      statut: 'en_attente'
    });
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      // La transaction a déjà été annulée ou fermée.
    }
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur création intervention arbre:', error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur lors de la déclaration de l'intervention"
    });
  } finally {
    connection.release();
  }
}

/**
 * Interventions du citoyen connecté (pour la page Green Rewards).
 */
async function getMyTreeInterventions(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const { page, limit, offset } = clampPagination(req.query.page, req.query.limit || 50);

  try {
    const [countRows] = await connection.query(
      'SELECT COUNT(*) AS total FROM tree_interventions WHERE utilisateur_email = ?',
      [user.email]
    );
    const [interventions] = await connection.query(
      `${INTERVENTION_SELECT}
        WHERE ti.utilisateur_email = ?
        ORDER BY ti.created_at DESC
        LIMIT ? OFFSET ?`,
      [user.email, limit, offset]
    );

    return res.json({
      success: true,
      data: interventions,
      total: Number(countRows[0]?.total || 0),
      page,
      totalPages: Math.ceil(Number(countRows[0]?.total || 0) / limit)
    });
  } catch (error) {
    console.error('Erreur récupération interventions utilisateur:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Obtenir toutes les interventions (paginées, admin/agents).
 */
async function getAllTreeInterventions(req, res) {
  const connection = await getPool().getConnection();
  const { statut, type_intervention, quartier } = req.query;
  const { page, limit, offset } = clampPagination(req.query.page, req.query.limit);

  try {
    let whereClause = '';
    const params = [];

    if (statut) {
      whereClause += ' AND ti.statut = ?';
      params.push(statut);
    }
    if (type_intervention) {
      whereClause += ' AND ti.type_intervention = ?';
      params.push(String(type_intervention).toLowerCase());
    }
    if (quartier && quartier !== 'all') {
      whereClause += ' AND a.quartier = ?';
      params.push(quartier);
    }

    const [countRows] = await connection.query(
      `SELECT COUNT(*) AS total
         FROM tree_interventions ti
         JOIN arbres a ON a.id = ti.arbre_id
        WHERE 1 = 1 ${whereClause}`,
      params
    );

    const [interventions] = await connection.query(
      `${INTERVENTION_SELECT}
        WHERE 1 = 1 ${whereClause}
        ORDER BY ti.created_at DESC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return res.json({
      success: true,
      data: interventions,
      total: Number(countRows[0]?.total || 0),
      page,
      totalPages: Math.ceil(Number(countRows[0]?.total || 0) / limit)
    });
  } catch (error) {
    console.error('Erreur récupération interventions:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Obtenir une intervention par ID.
 */
async function getTreeInterventionById(req, res) {
  const connection = await getPool().getConnection();
  const { id } = req.params;

  try {
    const [interventions] = await connection.query(
      `${INTERVENTION_SELECT} WHERE ti.id = ? LIMIT 1`,
      [id]
    );

    if (interventions.length === 0) {
      return res.status(404).json({ success: false, message: 'Intervention introuvable' });
    }

    return res.json({ success: true, data: interventions[0] });
  } catch (error) {
    console.error('Erreur récupération intervention:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Valider ou refuser une intervention (agent/admin).
 * La validation crédite les points une seule fois et attribue les badges éligibles.
 */
async function updateTreeInterventionStatus(req, res) {
  const connection = await getPool().getConnection();
  const { id } = req.params;
  const { statut, motif_refus } = req.body || {};
  const { user: validatingUser } = req;

  try {
    if (!['valide', 'refuse'].includes(statut)) {
      throw new GreenRewardsError('Statut invalide. Utilisez « valide » ou « refuse ».', 400);
    }

    await connection.beginTransaction();

    const [existing] = await connection.query(
      'SELECT * FROM tree_interventions WHERE id = ? LIMIT 1 FOR UPDATE',
      [id]
    );
    if (existing.length === 0) {
      throw new GreenRewardsError('Intervention introuvable', 404);
    }
    const intervention = existing[0];

    const isAdmin = ['super_admin', 'administrateur'].includes(validatingUser.role);
    if (!isAdmin) {
      throw new GreenRewardsError(
        'Droits insuffisants pour valider cette intervention',
        403
      );
    }
    // Un administrateur ne peut pas valider sa propre intervention (sauf super_admin).
    if (
      intervention.utilisateur_email === validatingUser.email &&
      validatingUser.role !== 'super_admin'
    ) {
      throw new GreenRewardsError(
        'Vous ne pouvez pas valider votre propre intervention',
        403
      );
    }
    if (intervention.statut !== 'en_attente') {
      throw new GreenRewardsError('Cette intervention a déjà été traitée', 409);
    }

    const now = new Date();
    const updateData = {
      statut,
      date_validation: statut === 'valide' ? now.toISOString().slice(0, 10) : null,
      valide_par: statut === 'valide' ? validatingUser.email : null,
      motif_refus: statut === 'refuse' ? String(motif_refus || '').trim().slice(0, 255) || null : null
    };

    await connection.query('UPDATE tree_interventions SET ? WHERE id = ?', [updateData, id]);

    let pointsCredites = 0;
    let badgesAttribues = [];

    if (statut === 'valide') {
      const points = Number(intervention.points_accordes) || 0;
      const definition = INTERVENTION_TYPES[intervention.type_intervention];
      const [treeRows] = await connection.query(
        'SELECT espece FROM arbres WHERE id = ? LIMIT 1',
        [intervention.arbre_id]
      );
      const espece = treeRows[0]?.espece;
      const label = definition?.label || intervention.type_intervention;

      if (points > 0) {
        await creditWallet(connection, {
          email: intervention.utilisateur_email,
          points,
          raison: `${points} points pour ${label.toLowerCase()}${espece ? ` — ${espece}` : ''}`,
          referenceId: intervention.id
        });
        pointsCredites = points;
      }

      // Mettre à jour la fiche de l'arbre entretenu.
      if (['arroser', 'entretien'].includes(intervention.type_intervention)) {
        await connection.query(
          `UPDATE arbres
              SET dernier_entretien = ?, entretien = 'a_jour'
            WHERE id = ?`,
          [intervention.date_intervention || now.toISOString().slice(0, 10), intervention.arbre_id]
        );
      }

      badgesAttribues = await awardEligibleBadges(connection, intervention.utilisateur_email);
    }

    await connection.commit();

    const [updatedRows] = await connection.query(
      `${INTERVENTION_SELECT} WHERE ti.id = ? LIMIT 1`,
      [id]
    );

    return res.json({
      success: true,
      message:
        statut === 'valide'
          ? `Intervention validée : ${pointsCredites} points crédités.`
          : 'Intervention refusée.',
      data: updatedRows[0],
      intervention: updatedRows[0],
      points_credites: pointsCredites,
      badges_attribues: badgesAttribues
    });
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      // Transaction déjà terminée.
    }
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur mise à jour intervention:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

module.exports = {
  createTreeIntervention,
  getMyTreeInterventions,
  getAllTreeInterventions,
  getTreeInterventionById,
  updateTreeInterventionStatus
};
