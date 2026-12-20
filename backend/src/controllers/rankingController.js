const { getPool } = require('../config/db');
const {
  GreenRewardsError,
  generateId
} = require('../utils/greenRewards');
const {
  getChallengeProgress,
  getAvailableChallengesForUser
} = require('../utils/greenChallenges');

const clampLimit = (value, fallback = 10) => Math.min(100, Math.max(1, Number(value) || fallback));

/**
 * Classement des citoyens les plus actifs.
 * type = points (défaut) | interventions | quartier
 */
async function getRanking(req, res) {
  const connection = await getPool().getConnection();
  const { type = 'points' } = req.query;
  const limite = clampLimit(req.query.limite, 10);
  const offset = Math.max(0, Number(req.query.offset) || 0);

  try {
    let classement = [];
    let total = 0;

    if (type === 'quartier') {
      const [rows] = await connection.query(
        `SELECT a.quartier,
                COUNT(DISTINCT ti.utilisateur_email) AS participants,
                COUNT(ti.id) AS interventions_validees,
                COALESCE(SUM(ti.points_accordes), 0) AS total_points
           FROM tree_interventions ti
           JOIN arbres a ON a.id = ti.arbre_id
          WHERE ti.statut = 'valide' AND a.quartier IS NOT NULL AND a.quartier <> ''
          GROUP BY a.quartier
          ORDER BY total_points DESC, interventions_validees DESC, a.quartier ASC
          LIMIT ? OFFSET ?`,
        [limite, offset]
      );
      const [[countRow]] = await connection.query(
        `SELECT COUNT(DISTINCT a.quartier) AS total
           FROM tree_interventions ti
           JOIN arbres a ON a.id = ti.arbre_id
          WHERE ti.statut = 'valide' AND a.quartier IS NOT NULL AND a.quartier <> ''`
      );
      classement = rows;
      total = Number(countRow?.total || 0);
    } else {
      const orderBy =
        type === 'interventions'
          ? 'interventions_validees DESC, total_gagne DESC'
          : 'total_gagne DESC, interventions_validees DESC';

      const [rows] = await connection.query(
        `SELECT u.nom,
                CASE
                  WHEN u.email = ? THEN u.email
                  ELSE CONCAT(LEFT(u.email, 1), '***@', SUBSTRING_INDEX(u.email, '@', -1))
                END AS email,
                ew.total_gagne, ew.total_depense, ew.solde_points,
                COUNT(ti.id) AS interventions_validees
           FROM utilisateurs u
           JOIN eco_wallets ew ON u.email = ew.utilisateur_email
           LEFT JOIN tree_interventions ti
                  ON ti.utilisateur_email = u.email AND ti.statut = 'valide'
          WHERE u.role = 'utilisateur' AND u.actif = 1
          GROUP BY u.email, u.nom, ew.total_gagne, ew.total_depense, ew.solde_points
          ORDER BY ${orderBy}
          LIMIT ? OFFSET ?`,
        [req.user.email, limite, offset]
      );
      const [[countRow]] = await connection.query(
        `SELECT COUNT(*) AS total
           FROM utilisateurs u
           JOIN eco_wallets ew ON u.email = ew.utilisateur_email
          WHERE u.role = 'utilisateur' AND u.actif = 1`
      );
      classement = rows;
      total = Number(countRow?.total || 0);
    }

    return res.json({
      success: true,
      data: {
        classement,
        total,
        type,
        limite,
        offset
      }
    });
  } catch (error) {
    console.error('Erreur classement:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Classement des citoyens d'un quartier (via les arbres entretenus).
 */
async function getQuartierRanking(req, res) {
  const connection = await getPool().getConnection();
  const { quartier } = req.query;
  const limite = clampLimit(req.query.limite, 10);

  try {
    const safeQuartier = typeof quartier === 'string' ? quartier.trim() : '';
    if (!safeQuartier) {
      return res.status(400).json({ success: false, message: 'Quartier requis' });
    }

    const [ranking] = await connection.query(
      `SELECT u.nom,
              CASE
                WHEN u.email = ? THEN u.email
                ELSE CONCAT(LEFT(u.email, 1), '***@', SUBSTRING_INDEX(u.email, '@', -1))
              END AS email,
              ew.total_gagne, ew.solde_points,
              COUNT(ti.id) AS interventions_validees,
              COALESCE(SUM(ti.points_accordes), 0) AS points_quartier
         FROM utilisateurs u
         JOIN eco_wallets ew ON u.email = ew.utilisateur_email
         JOIN tree_interventions ti ON ti.utilisateur_email = u.email AND ti.statut = 'valide'
         JOIN arbres a ON a.id = ti.arbre_id
        WHERE u.role = 'utilisateur' AND u.actif = 1 AND a.quartier = ?
        GROUP BY u.email, u.nom, ew.total_gagne, ew.solde_points
        ORDER BY points_quartier DESC, interventions_validees DESC
        LIMIT ?`,
      [req.user.email, safeQuartier, limite]
    );

    const [[totalRow]] = await connection.query(
      `SELECT COUNT(DISTINCT ti.utilisateur_email) AS total
         FROM tree_interventions ti
         JOIN arbres a ON a.id = ti.arbre_id
         JOIN utilisateurs u ON u.email = ti.utilisateur_email
        WHERE ti.statut = 'valide' AND u.role = 'utilisateur' AND u.actif = 1
          AND a.quartier = ?`,
      [safeQuartier]
    );

    return res.json({
      success: true,
      data: {
        quartier: safeQuartier,
        classement: ranking,
        total: Number(totalRow?.total || 0)
      }
    });
  } catch (error) {
    console.error('Erreur classement quartier:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Attribuer un badge à un utilisateur s'il remplit les conditions du défi.
 * Route réservée aux administrateurs.
 */
async function awardBadge(req, res) {
  const connection = await getPool().getConnection();
  const { userEmail, badgeId, badgeName } = req.body || {};

  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      throw new GreenRewardsError('Droits insuffisants pour attribuer un badge', 403);
    }
    const targetEmail = typeof userEmail === 'string' ? userEmail.trim().toLowerCase() : '';
    const challengeId = typeof badgeId === 'string' ? badgeId.trim() : '';
    if (!targetEmail || !challengeId) {
      throw new GreenRewardsError('Email utilisateur et identifiant de défi requis', 400);
    }

    const [users] = await connection.query(
      'SELECT email FROM utilisateurs WHERE email = ? LIMIT 1',
      [targetEmail]
    );
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable' });
    }

    const [existing] = await connection.query(
      'SELECT * FROM citizen_badges WHERE utilisateur_email = ? AND badge_id = ? LIMIT 1',
      [targetEmail, challengeId]
    );
    if (existing.length > 0) {
      return res.json({ success: true, data: { alreadyEarned: true, badge: existing[0] } });
    }

    const [challenges] = await connection.query(
      "SELECT * FROM eco_challenges WHERE id = ? AND statut = 'actif' LIMIT 1",
      [challengeId]
    );
    if (challenges.length === 0) {
      return res.status(404).json({ success: false, message: 'Défi introuvable ou inactif' });
    }

    const challenge = challenges[0];
    const progress = await getChallengeProgress(connection, challenge, targetEmail);
    if (!progress.eligible) {
      return res.json({
        success: true,
        data: {
          eligible: false,
          current_progress: progress.progression,
          required_progress: progress.objectif
        }
      });
    }

    const badgeRowId = generateId('BDG', 6);
    const badgeNameToUse = String(badgeName || challenge.titre || 'Badge écologique').slice(0, 100);

    await connection.query(
      `INSERT INTO citizen_badges
         (id, utilisateur_email, badge_id, badge_nom, badge_description, obtenue_le)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [
        badgeRowId,
        targetEmail,
        challenge.id,
        badgeNameToUse,
        `Obtenu après ${progress.progression} ${progress.progression === 1 ? 'intervention validée' : 'interventions validées'}`
      ]
    );

    return res.json({
      success: true,
      data: {
        earned: true,
        badge: {
          badge_id: challenge.id,
          badge_nom: badgeNameToUse
        }
      }
    });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    if (error && error.code === 'ER_DUP_ENTRY') {
      return res.json({ success: true, data: { alreadyEarned: true } });
    }
    console.error('Erreur attribution badge:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Obtenir les badges et défis disponibles pour l'utilisateur connecté.
 */
async function getAvailableBadges(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;

  try {
    const { badges, defisDisponibles } = await getAvailableChallengesForUser(
      connection,
      user.email
    );

    return res.json({
      success: true,
      data: {
        badges_obtenus: badges,
        defis_disponibles: defisDisponibles,
        total_obtenus: badges.length,
        total_defis: defisDisponibles.length
      }
    });
  } catch (error) {
    console.error('Erreur badges disponibles:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

module.exports = {
  getRanking,
  getQuartierRanking,
  awardBadge,
  getAvailableBadges
};
