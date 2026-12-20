const { getPool } = require('../config/db');
const {
  GreenRewardsError,
  ensureWallet,
  getRewardsConfig,
  assertPositivePoints,
  roundFcfa
} = require('../utils/greenRewards');

const clampLimit = (value, fallback = 20) => Math.min(100, Math.max(1, Number(value) || fallback));

/**
 * Obtenir le portefeuille écologique de l'utilisateur connecté.
 * Le portefeuille est créé à la volée s'il n'existe pas encore.
 */
async function getEcoWallet(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;

  try {
    const walletRow = await ensureWallet(connection, user.email);

    const [transactions] = await connection.query(
      `SELECT * FROM eco_transactions
        WHERE utilisateur_email = ?
        ORDER BY date_transaction DESC
        LIMIT 10`,
      [user.email]
    );

    const [pendingRows] = await connection.query(
      `SELECT COUNT(*) AS nombre, COALESCE(SUM(points_accordes), 0) AS points
         FROM tree_interventions
        WHERE utilisateur_email = ? AND statut = 'en_attente'`,
      [user.email]
    );

    const [statsRows] = await connection.query(
      `SELECT COALESCE(SUM(CASE WHEN type = 'credit' THEN montant ELSE 0 END), 0) AS total_gagne,
              COALESCE(SUM(CASE WHEN type = 'debit' THEN montant ELSE 0 END), 0) AS total_depense
         FROM eco_transactions
        WHERE utilisateur_email = ?`,
      [user.email]
    );

    const wallet = {
      ...walletRow,
      solde_points: Number(walletRow?.solde_points || 0),
      total_gagne: Number(walletRow?.total_gagne || statsRows[0]?.total_gagne || 0),
      total_depense: Number(walletRow?.total_depense || statsRows[0]?.total_depense || 0)
    };

    const rewards = await getRewardsConfig(connection);

    return res.json({
      success: true,
      data: {
        wallet,
        last_transactions: transactions,
        pending: {
          count: Number(pendingRows[0]?.nombre || 0),
          points: Number(pendingRows[0]?.points || 0)
        },
        conversion_rate: rewards.conversion_points_fcfa
      }
    });
  } catch (error) {
    console.error('Erreur récupération portefeuille:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Obtenir l'historique paginé des transactions de points.
 */
async function getEcoTransactionHistory(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const { type } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = clampLimit(req.query.limit, 20);
  const offset = (page - 1) * limit;

  try {
    if (type && !['credit', 'debit'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Type de transaction invalide' });
    }

    const whereClause = type ? ' AND type = ?' : '';
    const whereParams = type ? [type] : [];

    const [countRows] = await connection.query(
      `SELECT COUNT(*) AS total FROM eco_transactions WHERE utilisateur_email = ?${whereClause}`,
      [user.email, ...whereParams]
    );

    const [transactions] = await connection.query(
      `SELECT * FROM eco_transactions
        WHERE utilisateur_email = ?${whereClause}
        ORDER BY date_transaction DESC, id DESC
        LIMIT ? OFFSET ?`,
      [user.email, ...whereParams, limit, offset]
    );

    const total = Number(countRows[0]?.total || 0);

    return res.json({
      success: true,
      data: transactions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Erreur historique transactions:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Simuler une conversion de points en réduction FCFA (aperçu avant paiement).
 */
async function convertPointsToRedemption(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const { points } = req.body || {};

  try {
    const pointsSouhaite = assertPositivePoints(points, 'Nombre de points');

    const config = await getRewardsConfig(connection);
    const conversionRate = config.conversion_points_fcfa;
    const montantFCFA = roundFcfa(pointsSouhaite * conversionRate);

    const wallet = await ensureWallet(connection, user.email);
    const soldeActuel = Number(wallet?.solde_points || 0);

    if (pointsSouhaite > soldeActuel) {
      throw new GreenRewardsError(
        `Solde insuffisant. Vous avez ${soldeActuel} points, demande de ${pointsSouhaite} points.`,
        400
      );
    }

    return res.json({
      success: true,
      data: {
        points_souhaite: pointsSouhaite,
        conversion_rate: conversionRate,
        montant_fcfa: montantFCFA,
        solde_restant: soldeActuel - pointsSouhaite
      }
    });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur conversion points:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

module.exports = {
  getEcoWallet,
  getEcoTransactionHistory,
  convertPointsToRedemption
};
