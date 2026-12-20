const { getPool } = require('../config/db');

const safeNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Obtenir les statistiques complètes du système Green Rewards.
 */
async function getEcoStats(pool) {
  const db = pool || getPool();
  try {
    const [[citoyens]] = await db.query(
      "SELECT COUNT(*) AS total FROM utilisateurs WHERE role = 'utilisateur' AND actif = 1"
    );
    const [[arbres]] = await db.query('SELECT COUNT(*) AS total FROM arbres');
    const [[interventions]] = await db.query(
      "SELECT COUNT(*) AS total FROM tree_interventions WHERE statut = 'valide'"
    );
    const [[interventionsEnAttente]] = await db.query(
      "SELECT COUNT(*) AS total FROM tree_interventions WHERE statut = 'en_attente'"
    );
    const [[points]] = await db.query(
      `SELECT COALESCE(SUM(total_gagne), 0) AS distribues,
              COALESCE(SUM(total_depense), 0) AS depenses,
              COALESCE(SUM(solde_points), 0) AS circulation
         FROM eco_wallets`
    );
    const [[partenaires]] = await db.query(
      'SELECT COUNT(*) AS total FROM partners WHERE actif = 1'
    );
    const [[transactions]] = await db.query(
      'SELECT COUNT(*) AS total FROM eco_transactions'
    );

    const [repartition] = await db.query(
      `SELECT a.quartier, ti.type_intervention, COUNT(*) AS count
         FROM tree_interventions ti
         JOIN arbres a ON a.id = ti.arbre_id
        WHERE ti.statut = 'valide'
        GROUP BY a.quartier, ti.type_intervention`
    );

    const [typeRepartition] = await db.query(
      `SELECT type_intervention, COUNT(*) AS count,
              COALESCE(SUM(points_accordes), 0) AS total_points
         FROM tree_interventions
        WHERE statut = 'valide'
        GROUP BY type_intervention`
    );

    const [[moyenne]] = await db.query(
      `SELECT COALESCE(AVG(points_accordes), 0) AS moyenne
         FROM tree_interventions
        WHERE statut = 'valide' AND points_accordes > 0`
    );

    return {
      total_citoyens: safeNumber(citoyens?.total),
      total_arbres: safeNumber(arbres?.total),
      total_interventions_validees: safeNumber(interventions?.total),
      total_interventions_en_attente: safeNumber(interventionsEnAttente?.total),
      total_points_distribues: safeNumber(points?.distribues),
      total_points_depenses: safeNumber(points?.depenses),
      total_points_actuels: safeNumber(points?.circulation),
      total_partenaires_actifs: safeNumber(partenaires?.total),
      volume_transactions: safeNumber(transactions?.total),
      repartition_quartier: repartition,
      repartition_type_intervention: typeRepartition,
      moyenne_points_par_intervention: safeNumber(moyenne?.moyenne)
    };
  } catch (error) {
    console.error('Erreur récupération stats eco:', error);
    return {
      total_citoyens: 0,
      total_arbres: 0,
      total_interventions_validees: 0,
      total_interventions_en_attente: 0,
      total_points_distribues: 0,
      total_points_depenses: 0,
      total_points_actuels: 0,
      total_partenaires_actifs: 0,
      volume_transactions: 0,
      repartition_quartier: [],
      repartition_type_intervention: [],
      moyenne_points_par_intervention: 0
    };
  }
}

module.exports = { getEcoStats };
