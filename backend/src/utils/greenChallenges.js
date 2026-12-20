const { generateId, toNumber, INTERVENTION_TYPES } = require('./greenRewards');

const challengeInProgressSql = `
  statut = 'actif'
  AND date_debut <= CURDATE()
  AND (date_fin IS NULL OR date_fin >= CURDATE())
`;

const buildInterventionFilter = (unite, params) => {
  if (unite && INTERVENTION_TYPES[unite]) {
    params.push(unite);
    return ' AND ti.type_intervention = ?';
  }
  return '';
};

/**
 * Calcule la progression d'un utilisateur (ou d'un quartier) pour un défi.
 * - Défi individuel : interventions validées par l'utilisateur.
 * - Défi collectif : interventions validées sur les arbres du quartier ciblé
 *   (ou sur toute la ville si aucun quartier n'est précisé).
 * `unite` peut cibler un type d'intervention précis (arroser, entretien...).
 */
const getChallengeProgress = async (db, challenge, userEmail) => {
  const objectif = Math.max(1, toNumber(challenge.objectif, 1));
  let progress = 0;

  if (challenge.type === 'individuel') {
    const params = [userEmail];
    const typeFilter = buildInterventionFilter(challenge.unite, params);
    const [rows] = await db.query(
      `SELECT COUNT(*) AS total
         FROM tree_interventions ti
        WHERE ti.utilisateur_email = ? AND ti.statut = 'valide'${typeFilter}`,
      params
    );
    progress = toNumber(rows[0]?.total);
  } else {
    const params = [];
    const typeFilter = buildInterventionFilter(challenge.unite, params);
    const quartier = typeof challenge.quartier === 'string' ? challenge.quartier.trim() : '';
    const quartierFilter = quartier ? ' AND a.quartier = ?' : '';
    if (quartier) params.push(quartier);

    const [rows] = await db.query(
      `SELECT COUNT(*) AS total
         FROM tree_interventions ti
         JOIN arbres a ON a.id = ti.arbre_id
        WHERE ti.statut = 'valide'${quartierFilter}${typeFilter}`,
      params
    );
    progress = toNumber(rows[0]?.total);
  }

  const pourcentage = Math.min(100, Math.round((progress / objectif) * 100));
  return {
    progression: progress,
    objectif,
    pourcentage,
    eligible: progress >= objectif
  };
};

const getUserBadges = async (db, userEmail) => {
  const [rows] = await db.query(
    `SELECT cb.*, ec.titre AS challenge_titre, ec.description AS challenge_description,
            ec.objectif, ec.unite, ec.type AS challenge_type, ec.quartier
       FROM citizen_badges cb
       LEFT JOIN eco_challenges ec ON ec.id = cb.badge_id
      WHERE cb.utilisateur_email = ?
      ORDER BY cb.obtenue_le DESC`,
    [userEmail]
  );
  return rows;
};

const getAvailableChallengesForUser = async (db, userEmail) => {
  const [badges, challenges] = await Promise.all([
    getUserBadges(db, userEmail),
    db.query(
      `SELECT * FROM eco_challenges WHERE ${challengeInProgressSql} ORDER BY date_debut DESC, titre ASC`
    ).then(([rows]) => rows)
  ]);

  const earnedIds = new Set(badges.map((badge) => badge.badge_id));

  const defisDisponibles = [];
  for (const challenge of challenges) {
    const alreadyEarned = earnedIds.has(challenge.id);
    const progress = await getChallengeProgress(db, challenge, userEmail);
    defisDisponibles.push({
      ...challenge,
      ...progress,
      eligible: progress.eligible && !alreadyEarned,
      deja_obtenu: alreadyEarned,
      alreadyEarned
    });
  }

  return { badges, defisDisponibles };
};

/**
 * Attribue automatiquement les badges des défis actifs atteints par l'utilisateur.
 * Idempotent grâce à la clé unique (utilisateur_email, badge_id).
 */
const awardEligibleBadges = async (db, userEmail) => {
  const [challenges] = await db.query(
    `SELECT * FROM eco_challenges WHERE ${challengeInProgressSql}`
  );

  const awarded = [];
  for (const challenge of challenges) {
    const progress = await getChallengeProgress(db, challenge, userEmail);
    if (!progress.eligible) continue;

    const [existing] = await db.query(
      'SELECT id FROM citizen_badges WHERE utilisateur_email = ? AND badge_id = ? LIMIT 1',
      [userEmail, challenge.id]
    );
    if (existing.length > 0) continue;

    const badgeRowId = generateId('BDG', 6);
    try {
      await db.query(
        `INSERT INTO citizen_badges (id, utilisateur_email, badge_id, badge_nom, badge_description, obtenue_le)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [
          badgeRowId,
          userEmail,
          challenge.id,
          String(challenge.titre || 'Badge écologique').slice(0, 100),
          challenge.description || `Objectif atteint : ${progress.objectif} ${challenge.unite || 'interventions'}`
        ]
      );
      awarded.push({
        badge_id: challenge.id,
        badge_nom: challenge.titre,
        badge_description: challenge.description
      });
    } catch (error) {
      // Un doublon concurrent (ER_DUP_ENTRY) ne doit pas interrompre la validation.
      if (error && error.code !== 'ER_DUP_ENTRY') throw error;
    }
  }

  return awarded;
};

module.exports = {
  getChallengeProgress,
  getUserBadges,
  getAvailableChallengesForUser,
  awardEligibleBadges
};
