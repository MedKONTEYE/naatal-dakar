const crypto = require('crypto');
const { getPool } = require('../config/db');
const {
  GreenRewardsError,
  generateId,
  getRewardsConfig,
  computeRedemptionQuote,
  ensureWallet,
  assertPositivePoints,
  debitWallet,
  roundFcfa
} = require('../utils/greenRewards');
const {
  isPaymentQrPayload,
  buildPaymentQrPayload,
  parsePaymentQrPayload
} = require('../utils/paymentQr');

const clampLimit = (value, fallback = 20) => Math.min(100, Math.max(1, Number(value) || fallback));

const PAYMENT_SELECT = `
  SELECT p.*, pa.nom AS partner_name, pa.type AS partner_type, pa.adresse AS partner_adresse
    FROM payments p
    JOIN partners pa ON pa.id = p.partner_id
`;

const PAYMENT_REQUEST_SELECT = `
  SELECT pr.*, p.nom AS partner_name, p.type AS partner_type,
         p.adresse AS partner_adresse, p.actif AS partner_actif
    FROM payment_requests pr
    JOIN partners p ON p.id = pr.partner_id
`;

const pad2 = (value) => String(value).padStart(2, '0');

const toMysqlDateTime = (date) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ` +
  `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;

const parseDateValue = (value) => {
  if (!value) return null;
  const normalized = String(value).includes(' ') && !String(value).includes('T')
    ? String(value).replace(' ', 'T')
    : String(value);
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const extractQrPayload = (body) => {
  const raw = body?.qr_code ?? body?.qr_payload ?? body?.code ?? body?.qr;
  return typeof raw === 'string' ? raw.trim() : '';
};

const serializeRequest = (row) => ({
  id: row.id,
  partner_id: row.partner_id,
  partner_nom: row.partner_name || row.partner_nom || null,
  partner_type: row.partner_type || null,
  partner_adresse: row.partner_adresse || null,
  montant_fcfa: roundFcfa(row.montant_fcfa),
  reference: row.reference,
  statut: row.statut,
  expire_le: row.expire_le || null,
  utilise_par: row.utilise_par || null,
  payment_id: row.payment_id || null,
  created_at: row.created_at || null
});

/**
 * Vérifie un QR code marchand signé et retourne la demande de paiement
 * correspondante, avec verrouillage éventuel pour la confirmation.
 */
async function resolvePaymentRequest(connection, rawQr, { forUpdate = false } = {}) {
  const parsed = parsePaymentQrPayload(rawQr);
  const [rows] = await connection.query(
    `${PAYMENT_REQUEST_SELECT} WHERE pr.id = ? LIMIT 1${forUpdate ? ' FOR UPDATE' : ''}`,
    [parsed.id]
  );

  if (rows.length === 0) {
    throw new GreenRewardsError('QR code de paiement introuvable', 404);
  }

  const request = rows[0];
  if (
    request.reference !== parsed.reference ||
    request.partner_id !== parsed.partner_id ||
    roundFcfa(request.montant_fcfa) !== roundFcfa(parsed.montant_fcfa)
  ) {
    throw new GreenRewardsError('QR code de paiement invalide ou altéré', 400);
  }
  if (!request.partner_actif) {
    throw new GreenRewardsError("Ce commerçant n'est plus actif", 400);
  }
  if (request.statut === 'utilise') {
    throw new GreenRewardsError(
      'Ce QR code de paiement a déjà été utilisé. Chaque QR est valable pour une seule transaction.',
      409
    );
  }
  if (request.statut === 'annule') {
    throw new GreenRewardsError('Ce QR code de paiement a été annulé', 400);
  }
  if (request.statut === 'expire') {
    throw new GreenRewardsError(
      "Ce QR code de paiement a expiré. Demandez au commerçant d'en générer un nouveau.",
      410
    );
  }
  if (request.statut !== 'en_attente') {
    throw new GreenRewardsError("Ce QR code de paiement n'est plus valide", 400);
  }

  const expiration = parseDateValue(request.expire_le);
  if (expiration && expiration.getTime() <= Date.now()) {
    throw new GreenRewardsError(
      "Ce QR code de paiement a expiré. Demandez au commerçant d'en générer un nouveau.",
      410
    );
  }

  return {
    parsed,
    request,
    partner: {
      id: request.partner_id,
      nom: request.partner_name,
      type: request.partner_type,
      adresse: request.partner_adresse
    }
  };
}

async function buildQuoteForUser(connection, email, request, partner) {
  const wallet = await ensureWallet(connection, email);
  const config = await getRewardsConfig(connection);
  const quote = computeRedemptionQuote({
    montantAchat: request.montant_fcfa,
    soldePoints: wallet?.solde_points ?? 0,
    config
  });

  return {
    type: 'paiement',
    partner,
    request: {
      id: request.id,
      reference: request.reference,
      montant_fcfa: quote.montant_achat,
      expire_le: request.expire_le || null,
      statut: request.statut
    },
    ...quote,
    points_disponibles: quote.solde_disponible,
    config: {
      conversion_points_fcfa: quote.taux_conversion,
      plafond_points_transaction: quote.plafond_points_transaction,
      pourcentage_max_reduction: quote.pourcentage_max_reduction
    },
    peut_payer: quote.points_utilisables > 0
  };
}

/**
 * Créer un QR code de paiement marchand (admin / agent autorisé).
 * Le QR généré contient le commerçant, le montant et une référence unique.
 */
async function createPaymentRequest(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const {
    partner_id,
    montant_fcfa,
    montant,
    reference,
    expire_minutes: rawExpireMinutes
  } = req.body || {};

  try {
    if (!['super_admin', 'administrateur'].includes(user.role)) {
      throw new GreenRewardsError('Droits insuffisants pour générer un QR de paiement', 403);
    }
    const partnerId = typeof partner_id === 'string' ? partner_id.trim() : '';
    if (!partnerId) {
      throw new GreenRewardsError('Commerçant requis', 400);
    }

    const rawAmount = montant_fcfa ?? montant;
    const amount = Number(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
      throw new GreenRewardsError("Le montant de l'achat doit être un nombre positif valide", 400);
    }
    const safeAmount = roundFcfa(amount);

    const expireMinutes = rawExpireMinutes === undefined || rawExpireMinutes === ''
      ? 30
      : Number(rawExpireMinutes);
    if (!Number.isInteger(expireMinutes) || expireMinutes < 1 || expireMinutes > 1440) {
      throw new GreenRewardsError("La durée de validité doit être un entier entre 1 et 1440 minutes", 400);
    }

    let safeReference = '';
    if (reference !== undefined && reference !== null && String(reference).trim() !== '') {
      safeReference = String(reference).trim();
      if (!/^[A-Za-z0-9_-]{3,80}$/.test(safeReference)) {
        throw new GreenRewardsError(
          'La référence doit contenir 3 à 80 caractères (lettres, chiffres, tirets ou underscores)',
          400
        );
      }
    } else {
      safeReference = `REF-${Date.now().toString(36).toUpperCase()}-${crypto
        .randomBytes(2)
        .toString('hex')
        .toUpperCase()}`;
    }

    const [partnerRows] = await connection.query(
      'SELECT * FROM partners WHERE id = ? LIMIT 1',
      [partnerId]
    );
    if (partnerRows.length === 0) {
      throw new GreenRewardsError('Commerçant introuvable', 404);
    }
    const partner = partnerRows[0];
    if (!partner.actif) {
      throw new GreenRewardsError("Ce commerçant n'est pas actif", 400);
    }

    const requestId = generateId('PRQ', 3);
    const expireLe = new Date(Date.now() + expireMinutes * 60 * 1000);
    const expireLeSql = toMysqlDateTime(expireLe);

    try {
      await connection.query(
        `INSERT INTO payment_requests
           (id, partner_id, montant_fcfa, reference, statut, expire_le, cree_par)
         VALUES (?, ?, ?, ?, 'en_attente', ?, ?)`,
        [requestId, partner.id, safeAmount, safeReference, expireLeSql, user?.email || null]
      );
    } catch (error) {
      if (error && error.code === 'ER_DUP_ENTRY') {
        throw new GreenRewardsError('Cette référence de paiement est déjà utilisée', 409);
      }
      throw error;
    }

    const [rows] = await connection.query(
      `${PAYMENT_REQUEST_SELECT} WHERE pr.id = ? LIMIT 1`,
      [requestId]
    );
    const request = rows[0];
    const qrPayload = buildPaymentQrPayload(request);

    return res.status(201).json({
      success: true,
      message: 'QR code de paiement généré avec succès',
      data: {
        ...serializeRequest(request),
        qr_payload: qrPayload,
        qr_code: qrPayload
      }
    });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur création demande de paiement:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Lister les dernières demandes de paiement marchand (admin).
 */
async function listPaymentRequests(req, res) {
  const connection = await getPool().getConnection();

  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Droits insuffisants' });
    }
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
    const [rows] = await connection.query(
      `${PAYMENT_REQUEST_SELECT} ORDER BY pr.created_at DESC, pr.id DESC LIMIT ?`,
      [limit]
    );

    const data = rows.map((row) => {
      const expiree =
        row.statut === 'en_attente' &&
        parseDateValue(row.expire_le) &&
        parseDateValue(row.expire_le).getTime() <= Date.now();
      return {
        ...serializeRequest(row),
        statut: expiree ? 'expire' : row.statut,
        qr_payload: row.statut === 'en_attente' && !expiree ? buildPaymentQrPayload(row) : null
      };
    });

    return res.json({ success: true, data });
  } catch (error) {
    console.error('Erreur liste demandes de paiement:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Scanner un QR code de paiement marchand et calculer la réduction en points.
 * Le calcul est toujours effectué côté serveur à partir du barème et des limites.
 */
async function scanCitizenQRCode(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const rawQr = extractQrPayload(req.body);

  try {
    if (!rawQr) {
      throw new GreenRewardsError('QR code requis', 400);
    }

    // Nouveau format : QR de paiement marchand signé, à usage unique.
    if (isPaymentQrPayload(rawQr)) {
      const { request, partner } = await resolvePaymentRequest(connection, rawQr);
      const quoteData = await buildQuoteForUser(connection, user.email, request, partner);
      return res.json({
        success: true,
        data: {
          ...quoteData,
          qr_code: rawQr
        }
      });
    }

    // Compatibilité avec les QR codes partenaires statiques existants.
    const identifiant = rawQr;
    const [rows] = await connection.query(
      `SELECT pq.id AS qr_id, pq.partner_id, pq.qr_code_identifiant, pq.expire_le,
              p.nom, p.type, p.adresse, p.actif
         FROM partner_qrcodes pq
         JOIN partners p ON p.id = pq.partner_id
        WHERE pq.qr_code_identifiant = ? AND pq.actif = 1
        LIMIT 1`,
      [identifiant]
    );

    if (rows.length === 0) {
      throw new GreenRewardsError('QR code invalide ou désactivé', 404);
    }
    const qr = rows[0];
    if (qr.expire_le && new Date(qr.expire_le).getTime() < Date.now()) {
      throw new GreenRewardsError('QR code expiré', 400);
    }
    if (!qr.actif) {
      throw new GreenRewardsError('Partenaire inactif', 400);
    }

    return res.json({
      success: true,
      data: {
        type: 'partenaire',
        partner: {
          id: qr.partner_id,
          nom: qr.nom,
          type: qr.type,
          adresse: qr.adresse
        },
        qr_code_identifiant: qr.qr_code_identifiant,
        message:
          "Ce QR code identifie le commerçant mais ne contient pas de montant d'achat. Demandez le QR de paiement généré pour cette transaction."
      }
    });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur scan QR code:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Confirmer et régler un paiement marchand avec les points.
 * Transaction atomique et idempotente : verrouillage de la demande et du
 * portefeuille, contrôle des limites, débit unique et reçu complet.
 */
async function confirmQrPayment(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const rawQr = extractQrPayload(req.body);

  try {
    if (!rawQr) {
      throw new GreenRewardsError('QR code requis', 400);
    }
    if (!isPaymentQrPayload(rawQr)) {
      throw new GreenRewardsError('QR code de paiement invalide', 400);
    }

    await connection.beginTransaction();

    // Verrouille la demande de paiement pour empêcher toute double utilisation.
    const { request, partner } = await resolvePaymentRequest(connection, rawQr, {
      forUpdate: true
    });

    await ensureWallet(connection, user.email);
    const [lockedWalletRows] = await connection.query(
      'SELECT * FROM eco_wallets WHERE utilisateur_email = ? LIMIT 1 FOR UPDATE',
      [user.email]
    );
    const soldeActuel = Number(lockedWalletRows[0]?.solde_points ?? 0);

    const config = await getRewardsConfig(connection);
    const quote = computeRedemptionQuote({
      montantAchat: request.montant_fcfa,
      soldePoints: soldeActuel,
      config
    });

    if (quote.points_utilisables <= 0 || quote.reduction_fcfa <= 0) {
      if (soldeActuel <= 0) {
        throw new GreenRewardsError(
          "Solde de points insuffisant : vous n'avez aucun point disponible pour cette transaction.",
          400
        );
      }
      throw new GreenRewardsError(
        "Les limites d'utilisation des points ne permettent aucune réduction sur cet achat.",
        400
      );
    }

    const paymentId = generateId('PAY', 3);
    const transactionId = await debitWallet(connection, {
      email: user.email,
      points: quote.points_utilisables,
      raison: `Achat de ${quote.montant_achat} FCFA chez ${partner.nom} — réduction Green Rewards`,
      referenceId: paymentId
    });
    if (!transactionId) {
      throw new GreenRewardsError('Solde insuffisant', 400);
    }

    // Le statut conditionnel constitue une seconde barrière anti-double transaction.
    const [requestUpdate] = await connection.query(
      `UPDATE payment_requests
          SET statut = 'utilise', utilise_par = ?, payment_id = ?
        WHERE id = ? AND statut = 'en_attente'`,
      [user.email, paymentId, request.id]
    );
    if (!requestUpdate.affectedRows) {
      throw new GreenRewardsError(
        'Ce QR code de paiement a déjà été utilisé. Chaque QR est valable pour une seule transaction.',
        409
      );
    }

    try {
      await connection.query(
        `INSERT INTO payments
           (id, utilisateur_email, partner_id, type, montant_fcfa, montant_achat,
            reduction_fcfa, reste_a_payer, taux_conversion, solde_apres,
            reference_paiement, payment_request_id, points_deboursees,
            qr_code_scan, statut, date_transaction, date_regulation)
         VALUES (?, ?, ?, 'paiement', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'valide', NOW(), CURDATE())`,
        [
          paymentId,
          user.email,
          partner.id,
          quote.reduction_fcfa,
          quote.montant_achat,
          quote.reduction_fcfa,
          quote.reste_a_payer,
          quote.taux_conversion,
          quote.points_apres,
          request.reference,
          request.id,
          quote.points_utilisables,
          request.id
        ]
      );
    } catch (error) {
      if (error && error.code === 'ER_DUP_ENTRY') {
        throw new GreenRewardsError(
          'Cette référence de paiement a déjà été enregistrée pour une autre transaction.',
          409
        );
      }
      throw error;
    }

    // Le partenaire cumule le montant de la réduction à régler.
    await connection.query(
      'UPDATE partners SET solde_redemption = solde_redemption + ? WHERE id = ?',
      [quote.reduction_fcfa, partner.id]
    );

    await connection.commit();

    const [paymentRows] = await connection.query(
      `${PAYMENT_SELECT} WHERE p.id = ? LIMIT 1`,
      [paymentId]
    );

    return res.status(201).json({
      success: true,
      message: `Paiement validé chez ${partner.nom} : ${quote.points_utilisables} points utilisés pour ${quote.reduction_fcfa} FCFA de réduction.`,
      data: paymentRows[0],
      solde_restant: quote.points_apres,
      points_apres: quote.points_apres,
      conversion_rate: quote.taux_conversion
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
    console.error('Erreur confirmation paiement QR:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Convertir des points en réduction chez un partenaire (ancien flux manuel).
 * Le montant FCFA est toujours calculé côté serveur à partir du barème.
 * L'opération est atomique : débit des points, transaction et paiement.
 */
async function initiatePayment(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const { partner_id, qr_code_scan } = req.body || {};
  const rawPoints = req.body?.points_a_debiter ?? req.body?.points;

  try {
    const partnerId = typeof partner_id === 'string' ? partner_id.trim() : '';
    if (!partnerId) {
      throw new GreenRewardsError('Partenaire requis', 400);
    }
    const points = assertPositivePoints(rawPoints, 'Nombre de points');

    await connection.beginTransaction();

    const [partnerRows] = await connection.query(
      'SELECT * FROM partners WHERE id = ? LIMIT 1 FOR UPDATE',
      [partnerId]
    );
    if (partnerRows.length === 0) {
      throw new GreenRewardsError('Partenaire introuvable', 404);
    }
    const partner = partnerRows[0];
    if (!partner.actif) {
      throw new GreenRewardsError("Ce partenaire n'est plus actif", 400);
    }

    // Vérification optionnelle du QR code du partenaire.
    let qrScan = null;
    if (qr_code_scan) {
      const identifiant = String(qr_code_scan).trim();
      const [qrRows] = await connection.query(
        'SELECT * FROM partner_qrcodes WHERE qr_code_identifiant = ? AND actif = 1 LIMIT 1',
        [identifiant]
      );
      if (qrRows.length === 0) {
        throw new GreenRewardsError('QR code invalide ou désactivé', 400);
      }
      const qr = qrRows[0];
      if (qr.partner_id !== partner.id) {
        throw new GreenRewardsError("Ce QR code n'appartient pas au partenaire sélectionné", 400);
      }
      if (qr.expire_le && new Date(qr.expire_le).getTime() < Date.now()) {
        throw new GreenRewardsError('QR code expiré', 400);
      }
      qrScan = identifiant;
    }

    const wallet = await ensureWallet(connection, user.email);
    const [lockedWallet] = await connection.query(
      'SELECT * FROM eco_wallets WHERE utilisateur_email = ? LIMIT 1 FOR UPDATE',
      [user.email]
    );
    const soldeActuel = Number(lockedWallet[0]?.solde_points ?? wallet?.solde_points ?? 0);
    if (points > soldeActuel) {
      throw new GreenRewardsError(
        `Solde insuffisant. Vous avez ${soldeActuel} points, demande de ${points} points.`,
        400
      );
    }

    const config = await getRewardsConfig(connection);
    const plafond = Number(config.plafond_points_transaction || 0);
    if (plafond > 0 && points > plafond) {
      throw new GreenRewardsError(
        `Le plafond configuré est de ${plafond} points par transaction.`,
        400
      );
    }
    const conversionRate = config.conversion_points_fcfa;
    const montantFcfa = roundFcfa(points * conversionRate);

    const paymentId = generateId('PAY');
    const transactionId = await debitWallet(connection, {
      email: user.email,
      points,
      raison: `Réduction de ${montantFcfa} FCFA chez ${partner.nom}`,
      referenceId: paymentId
    });
    if (!transactionId) {
      throw new GreenRewardsError('Solde insuffisant', 400);
    }

    await connection.query(
      `INSERT INTO payments
         (id, utilisateur_email, partner_id, type, montant_fcfa, reduction_fcfa,
          points_deboursees, qr_code_scan, statut, date_transaction, date_regulation)
       VALUES (?, ?, ?, 'reduction', ?, ?, ?, ?, 'valide', NOW(), CURDATE())`,
      [paymentId, user.email, partner.id, montantFcfa, montantFcfa, points, qrScan]
    );

    // Le partenaire cumule le montant à régler (suivi de sa rédemption).
    await connection.query(
      'UPDATE partners SET solde_redemption = solde_redemption + ? WHERE id = ?',
      [montantFcfa, partner.id]
    );

    await connection.commit();

    const [paymentRows] = await connection.query(
      `${PAYMENT_SELECT} WHERE p.id = ? LIMIT 1`,
      [paymentId]
    );

    return res.status(201).json({
      success: true,
      message: `${points} points convertis en ${montantFcfa} FCFA chez ${partner.nom}.`,
      data: paymentRows[0],
      solde_restant: soldeActuel - points,
      conversion_rate: conversionRate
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
    console.error('Erreur initiation paiement:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Valider un paiement en attente (traitement manuel admin/agent).
 * Les paiements initiés par le nouveau flux sont déjà validés immédiatement.
 */
async function validatePayment(req, res) {
  const connection = await getPool().getConnection();
  const { payment_id } = req.params;
  const { user: validatingUser } = req;

  try {
    if (!['super_admin', 'administrateur'].includes(validatingUser.role)) {
      throw new GreenRewardsError('Droits insuffisants pour valider un paiement', 403);
    }
    await connection.beginTransaction();

    const [payments] = await connection.query(
      'SELECT * FROM payments WHERE id = ? LIMIT 1 FOR UPDATE',
      [payment_id]
    );
    if (payments.length === 0) {
      throw new GreenRewardsError('Transaction introuvable', 404);
    }
    const payment = payments[0];

    if (payment.statut !== 'en_attente') {
      throw new GreenRewardsError('Cette transaction a déjà été traitée', 409);
    }
    if (!['super_admin', 'administrateur'].includes(validatingUser.role)) {
      throw new GreenRewardsError('Droits insuffisants', 403);
    }

    await connection.query(
      `UPDATE payments SET statut = 'valide', date_regulation = CURDATE() WHERE id = ?`,
      [payment_id]
    );

    await connection.query(
      'UPDATE partners SET solde_redemption = solde_redemption + ? WHERE id = ?',
      [payment.montant_fcfa, payment.partner_id]
    );

    await connection.commit();

    const [updatedPayment] = await connection.query(
      `${PAYMENT_SELECT} WHERE p.id = ? LIMIT 1`,
      [payment_id]
    );

    return res.json({
      success: true,
      message: 'Transaction validée avec succès',
      data: updatedPayment[0]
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
    console.error('Erreur validation paiement:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Historique des conversions/réductions de l'utilisateur connecté.
 */
async function getMyPayments(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = clampLimit(req.query.limit, 20);
  const offset = (page - 1) * limit;

  try {
    const [countRows] = await connection.query(
      'SELECT COUNT(*) AS total FROM payments WHERE utilisateur_email = ?',
      [user.email]
    );
    const [payments] = await connection.query(
      `${PAYMENT_SELECT}
        WHERE p.utilisateur_email = ?
        ORDER BY p.date_transaction DESC, p.id DESC
        LIMIT ? OFFSET ?`,
      [user.email, limit, offset]
    );

    const total = Number(countRows[0]?.total || 0);
    return res.json({
      success: true,
      data: payments,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Erreur récupération paiements:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

module.exports = {
  initiatePayment,
  validatePayment,
  getMyPayments,
  scanCitizenQRCode,
  confirmQrPayment,
  createPaymentRequest,
  listPaymentRequests
};
