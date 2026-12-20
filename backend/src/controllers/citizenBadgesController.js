const { getPool } = require('../config/db');
const {
  getChallengeProgress,
  getUserBadges,
  getAvailableChallengesForUser
} = require('../utils/greenChallenges');

/**
 * Obtenir les badges du citoyen connecté.
 */
async function getCitizenBadges(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;

  try {
    const badges = await getUserBadges(connection, user.email);

    const badgeCounts = {};
    badges.forEach((badge) => {
      const type = String(badge.badge_nom || 'Badge').split(' ')[0] || 'inconnu';
      badgeCounts[type] = (badgeCounts[type] || 0) + 1;
    });

    return res.json({
      success: true,
      data: {
        badges,
        badgeCounts,
        totalBadges: badges.length
      }
    });
  } catch (error) {
    console.error('Erreur récupération badges:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Obtenir les défis actifs avec la progression et les badges du citoyen.
 */
async function getAvailableChallenges(req, res) {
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
    console.error('Erreur défis disponibles:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Vérifier l'éligibilité d'un citoyen à un badge (défi).
 */
async function checkBadgeEligibility(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const { badge_id } = req.params;

  try {
    const [existing] = await connection.query(
      'SELECT * FROM citizen_badges WHERE utilisateur_email = ? AND badge_id = ? LIMIT 1',
      [user.email, badge_id]
    );

    if (existing.length > 0) {
      return res.json({
        success: true,
        data: {
          alreadyEarned: true,
          eligible: true,
          required_progress: 0,
          current_progress: 0,
          reason: 'Vous avez déjà obtenu ce badge.'
        }
      });
    }

    const [challenges] = await connection.query(
      "SELECT * FROM eco_challenges WHERE id = ? AND statut = 'actif' LIMIT 1",
      [badge_id]
    );
    if (challenges.length === 0) {
      return res.status(404).json({ success: false, message: 'Défi introuvable' });
    }

    const progress = await getChallengeProgress(connection, challenges[0], user.email);

    return res.json({
      success: true,
      data: {
        alreadyEarned: false,
        eligible: progress.eligible,
        required_progress: progress.objectif,
        current_progress: progress.progression,
        pourcentage: progress.pourcentage,
        reason: progress.eligible
          ? 'Félicitations ! Vous pouvez obtenir ce badge.'
          : 'Continuez vos efforts pour atteindre l’objectif.'
      }
    });
  } catch (error) {
    console.error('Erreur vérification badge:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

module.exports = {
  getCitizenBadges,
  getAvailableChallenges,
  checkBadgeEligibility
};
