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
const { hashUploadedUrl } = require('../middleware/upload');

const clampPagination = (page, limit) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  return { page: safePage, limit: safeLimit, offset: (safePage - 1) * safeLimit };
};

const INTERVENTION_SELECT = `
  SELECT ti.*, u.nom AS utilisateur_nom, u.telephone AS utilisateur_telephone,
         a.espece, a.quartier, a.site, a.coord AS arbre_coord, a.code AS arbre_code,
         a.photo_url AS arbre_photo, a.statut_publication, a.statut_vie
    FROM tree_interventions ti
    JOIN utilisateurs u ON u.email = ti.utilisateur_email
    JOIN arbres a ON a.id = ti.arbre_id
`;

const parseCoord = (value) => {
  if (!value) return null;
  let candidate = value;
  if (typeof candidate === 'string') {
    try {
      candidate = JSON.parse(candidate);
    } catch (error) {
      return null;
    }
  }
  if (Array.isArray(candidate) && candidate.length >= 2) {
    const lat = Number(candidate[0]);
    const lng = Number(candidate[1]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  if (typeof candidate === 'object') {
    const lat = Number(candidate.lat ?? candidate.latitude);
    const lng = Number(candidate.lng ?? candidate.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  return null;
};

const haversineMetres = (pointA, pointB) => {
  if (!pointA || !pointB) return null;
  const toRad = (value) => (value * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(pointB[0] - pointA[0]);
  const dLng = toRad(pointB[1] - pointA[1]);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(pointA[0])) * Math.cos(toRad(pointB[0])) * Math.sin(dLng / 2) ** 2;
  return Math.round(earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

const normalizePlantId = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const match = raw.match(/NTD-[A-Z]{3}-\d{6}/i);
  if (match) return match[0].toUpperCase();
  try {
    const url = new URL(raw);
    const segments = url.pathname.split('/').filter(Boolean);
    return decodeURIComponent(segments[segments.length - 1] || '').trim();
  } catch (error) {
    return raw.slice(0, 50);
  }
};

const cleanPhotoUrl = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const cleaned = String(value).trim();
  if (cleaned.length > 500) {
    throw new GreenRewardsError('URL de photo trop longue', 400);
  }
  if (!/^(\/uploads\/|https?:\/\/)/i.test(cleaned)) {
    throw new GreenRewardsError('URL de photo invalide', 400);
  }
  return cleaned;
};

const cleanInterventionDate = (value) => {
  if (!value) return new Date().toISOString().slice(0, 10);
  const cleaned = String(value).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    throw new GreenRewardsError('La date de l’intervention doit être au format AAAA-MM-JJ', 400);
  }
  const date = new Date(`${cleaned}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== cleaned) {
    throw new GreenRewardsError('Date d’intervention invalide', 400);
  }
  if (cleaned > new Date().toISOString().slice(0, 10)) {
    throw new GreenRewardsError('La date de l’intervention ne peut pas être dans le futur', 400);
  }
  return cleaned;
};

const cleanInterventionTime = (value) => {
  if (!value) return new Date().toTimeString().slice(0, 8);
  const cleaned = String(value).trim();
  const match = cleaned.match(/^(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) {
    throw new GreenRewardsError('L’heure de l’intervention doit être au format HH:MM', 400);
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] || 0);
  if (hours > 23 || minutes > 59 || seconds > 59) {
    throw new GreenRewardsError('Heure d’intervention invalide', 400);
  }
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

/**
 * Déclarer une intervention citoyenne (arrosage, entretien, reboisement, nettoyage).
 * Les points sont calculés depuis le barème mais crédités uniquement après validation.
 */
async function createTreeIntervention(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const body = req.body || {};
  const {
    arbre_id,
    plant_id,
    plant_code,
    qr_code,
    type_intervention,
    coord_gps,
    photo_proof_url,
    photo_avant_url,
    photo_apres_url,
    photo_hash,
    description,
    date_intervention,
    heure_intervention,
    source
  } = body;

  try {
    const arbreId = normalizePlantId(arbre_id || plant_id || plant_code || qr_code);
    const type = typeof type_intervention === 'string' ? type_intervention.trim().toLowerCase() : '';

    if (!arbreId || !type) {
      throw new GreenRewardsError("Identifiant de la plante et type d'intervention requis", 400);
    }
    if (!INTERVENTION_TYPES[type]) {
      throw new GreenRewardsError(
        `Type d'intervention invalide. Valeurs acceptées : ${Object.keys(INTERVENTION_TYPES).join(', ')}`,
        400
      );
    }

    const cleanDescription = description
      ? String(description).replace(/<[^>]*>/g, '').trim().slice(0, 3000)
      : '';
    const cleanProof = cleanPhotoUrl(photo_proof_url);
    const cleanBefore = cleanPhotoUrl(photo_avant_url);
    const cleanAfter = cleanPhotoUrl(photo_apres_url);
    const cleanDate = cleanInterventionDate(date_intervention);
    const cleanTime = cleanInterventionTime(heure_intervention);
    const cleanSource = ['qr', 'manuel', 'scan', 'enregistrement'].includes(String(source || '').toLowerCase())
      ? String(source).toLowerCase()
      : 'qr';

    let computedHash = null;
    if (photo_hash && /^[a-f0-9]{64}$/i.test(String(photo_hash))) {
      computedHash = String(photo_hash).toLowerCase();
    } else if (cleanProof) {
      computedHash = hashUploadedUrl(cleanProof);
    }

    const point = parseCoord(coord_gps);

    await connection.beginTransaction();

    const [arbres] = await connection.query(
      `SELECT id, code, espece, quartier, coord, statut_publication, statut_vie
         FROM arbres WHERE id = ? OR code = ? LIMIT 1 FOR UPDATE`,
      [arbreId, arbreId]
    );
    if (arbres.length === 0) {
      throw new GreenRewardsError('Plante ou arbre introuvable', 404);
    }
    const arbre = arbres[0];
    if (arbre.statut_publication !== 'publie') {
      throw new GreenRewardsError(
        "Cette plante n'est pas encore publiée. La participation à l'entretien sera disponible après validation.",
        403
      );
    }
    if (arbre.statut_vie === 'supprime') {
      throw new GreenRewardsError("Cette plante a été supprimée et n'accepte plus d'interventions.", 410);
    }

    // Protection anti-doublon : une seule intervention en attente par plante et par citoyen.
    const [pending] = await connection.query(
      `SELECT id FROM tree_interventions
        WHERE utilisateur_email = ? AND arbre_id = ? AND statut = 'en_attente'
        LIMIT 1`,
      [user.email, arbre.id]
    );
    if (pending.length > 0) {
      throw new GreenRewardsError(
        'Vous avez déjà une intervention en attente de validation pour cette plante.',
        409
      );
    }

    // Règle de fréquence : pas deux fois la même action validée dans les 24 heures.
    const [recent] = await connection.query(
      `SELECT id FROM tree_interventions
        WHERE utilisateur_email = ? AND arbre_id = ? AND type_intervention = ?
          AND statut = 'valide' AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
        LIMIT 1`,
      [user.email, arbre.id, type]
    );
    if (recent.length > 0) {
      throw new GreenRewardsError(
        'Cette intervention a déjà été validée pour cette plante il y a moins de 24 heures.',
        409
      );
    }

    // Protection contre la réutilisation d'une même photo justificative.
    if (computedHash) {
      const [duplicatePhoto] = await connection.query(
        'SELECT id FROM tree_interventions WHERE photo_hash = ? LIMIT 1',
        [computedHash]
      );
      if (duplicatePhoto.length > 0) {
        throw new GreenRewardsError(
          'Cette photographie a déjà été utilisée pour une autre intervention.',
          409
        );
      }
    }

    const plantCoord = parseCoord(arbre.coord);
    const distance = point && plantCoord ? haversineMetres(point, plantCoord) : null;
    let verificationNotes = null;
    if (distance !== null && distance > 2000) {
      verificationNotes = `Localisation déclarée à ${distance} m de la plante enregistrée — à vérifier par un agent.`;
    }

    const config = await getRewardsConfig(connection);
    const points = getInterventionReward(config, type);
    const definition = INTERVENTION_TYPES[type];
    const interventionId = generateId('INT', 4);

    await connection.query(
      `INSERT INTO tree_interventions
         (id, utilisateur_email, arbre_id, type_intervention, points_accordes,
          date_intervention, heure_intervention, coord_gps, photo_proof_url,
          photo_avant_url, photo_apres_url, photo_hash, description, source,
          distance_metres, verification_notes, statut, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'en_attente', NOW())`,
      [
        interventionId,
        user.email,
        arbre.id,
        type,
        points,
        cleanDate,
        cleanTime,
        point ? JSON.stringify(point) : null,
        cleanProof,
        cleanBefore,
        cleanAfter,
        computedHash,
        cleanDescription,
        cleanSource,
        distance,
        verificationNotes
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
      message: `Intervention « ${definition.label} » déclarée pour ${arbre.code || arbre.id}. ${points} points seront crédités après validation par un agent.`,
      data: intervention,
      intervention,
      points_potentiels: points,
      points_credites: 0,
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
  const { statut, type_intervention, quartier, arbre_id, plant_id } = req.query;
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
    if (arbre_id || plant_id) {
      whereClause += ' AND ti.arbre_id = ?';
      params.push(String(arbre_id || plant_id).trim().slice(0, 50));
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

      // Mettre à jour la fiche de la plante entretenue.
      if (['arroser', 'entretien', 'compost', 'protection', 'reboisement'].includes(intervention.type_intervention)) {
        await connection.query(
          `UPDATE arbres
              SET dernier_entretien = ?, entretien = 'a_jour'
            WHERE id = ?`,
          [intervention.date_intervention || now.toISOString().slice(0, 10), intervention.arbre_id]
        );
      }

      // Un signalement validé place la plante sous surveillance (état « malade »).
      if (intervention.type_intervention === 'signalement') {
        const [plantRows] = await connection.query(
          'SELECT statut_vie, etat FROM arbres WHERE id = ? LIMIT 1',
          [intervention.arbre_id]
        );
        const currentStatus = plantRows[0]?.statut_vie;
        if (currentStatus && !['mort', 'deplace', 'supprime'].includes(currentStatus)) {
          await connection.query(
            "UPDATE arbres SET statut_vie = 'malade', etat = 'moyen' WHERE id = ?",
            [intervention.arbre_id]
          );
          await connection.query(
            `INSERT INTO plant_status_history
               (id, plant_id, ancien_statut, nouveau_statut, motif, modifie_par)
             VALUES (?, ?, ?, 'malade', ?, ?)`,
            [
              generateId('PSH', 3),
              intervention.arbre_id,
              currentStatus,
              `Signalement validé : ${String(intervention.description || '').slice(0, 180) || 'détérioration constatée'}`,
              validatingUser.email
            ]
          );
        }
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
