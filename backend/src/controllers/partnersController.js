const { getPool } = require('../config/db');
const {
  PARTNER_TYPES,
  GreenRewardsError,
  generateId
} = require('../utils/greenRewards');

const PARTNER_PUBLIC_COLUMNS =
  'id, nom, type, adresse, coord_gps, actif, created_at, updated_at';

const validatePartnerType = (value) => {
  const type = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!PARTNER_TYPES.includes(type)) {
    throw new GreenRewardsError(
      `Type de partenaire invalide. Valeurs acceptées : ${PARTNER_TYPES.join(', ')}`,
      400
    );
  }
  return type;
};

const validatePartnerName = (value) => {
  const nom = typeof value === 'string' ? value.trim() : '';
  if (nom.length < 2 || nom.length > 255) {
    throw new GreenRewardsError('Le nom du partenaire doit contenir entre 2 et 255 caractères', 400);
  }
  return nom;
};

const validateAddress = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const adresse = String(value).trim();
  if (adresse.length > 500) {
    throw new GreenRewardsError("L'adresse ne doit pas dépasser 500 caractères", 400);
  }
  return adresse || null;
};

/**
 * Obtenir tous les partenaires actifs.
 */
async function getAllPartners(req, res) {
  const connection = await getPool().getConnection();

  try {
    const [partners] = await connection.query(
      `SELECT ${PARTNER_PUBLIC_COLUMNS}
         FROM partners
        WHERE actif = 1
        ORDER BY nom ASC`
    );

    return res.json({ success: true, data: partners });
  } catch (error) {
    console.error('Erreur récupération partenaires:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Obtenir un partenaire par ID.
 */
async function getPartnerById(req, res) {
  const connection = await getPool().getConnection();
  const { id } = req.params;

  try {
    const [partners] = await connection.query(
      `SELECT ${PARTNER_PUBLIC_COLUMNS} FROM partners WHERE id = ? LIMIT 1`,
      [id]
    );

    if (partners.length === 0) {
      return res.status(404).json({ success: false, message: 'Partenaire introuvable' });
    }

    return res.json({ success: true, data: partners[0] });
  } catch (error) {
    console.error('Erreur récupération partenaire:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Créer un nouveau partenaire (admin).
 */
async function createPartner(req, res) {
  const connection = await getPool().getConnection();
  const { user } = req;
  const { nom, type, adresse, coord_gps } = req.body || {};

  try {
    if (!['super_admin', 'administrateur'].includes(user?.role)) {
      throw new GreenRewardsError('Droits insuffisants', 403);
    }
    const safeNom = validatePartnerName(nom);
    const safeType = validatePartnerType(type);
    const safeAdresse = validateAddress(adresse);
    const partnerId = generateId('PART');

    await connection.query(
      `INSERT INTO partners (id, nom, type, adresse, coord_gps, actif, modifie_par)
       VALUES (?, ?, ?, ?, ?, 1, ?)`,
      [
        partnerId,
        safeNom,
        safeType,
        safeAdresse,
        coord_gps ? JSON.stringify(coord_gps) : null,
        user?.email || null
      ]
    );

    const [rows] = await connection.query(
      `SELECT ${PARTNER_PUBLIC_COLUMNS} FROM partners WHERE id = ? LIMIT 1`,
      [partnerId]
    );

    return res.status(201).json({
      success: true,
      message: 'Partenaire créé avec succès',
      data: rows[0]
    });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur création partenaire:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Mettre à jour un partenaire (admin).
 */
async function updatePartner(req, res) {
  const connection = await getPool().getConnection();
  const { id } = req.params;
  const { nom, type, adresse, actif, coord_gps } = req.body || {};
  const { user: updatingUser } = req;

  try {
    if (!['super_admin', 'administrateur'].includes(updatingUser.role)) {
      throw new GreenRewardsError('Droits insuffisants', 403);
    }

    const [partner] = await connection.query(
      'SELECT * FROM partners WHERE id = ? LIMIT 1',
      [id]
    );
    if (partner.length === 0) {
      return res.status(404).json({ success: false, message: 'Partenaire introuvable' });
    }

    const updateData = { modifie_par: updatingUser.email };
    if (nom !== undefined) updateData.nom = validatePartnerName(nom);
    if (type !== undefined) updateData.type = validatePartnerType(type);
    if (adresse !== undefined) updateData.adresse = validateAddress(adresse);
    if (coord_gps !== undefined) {
      updateData.coord_gps = coord_gps ? JSON.stringify(coord_gps) : null;
    }
    if (actif !== undefined) updateData.actif = actif ? 1 : 0;

    await connection.query('UPDATE partners SET ? WHERE id = ?', [updateData, id]);

    const [rows] = await connection.query(
      `SELECT ${PARTNER_PUBLIC_COLUMNS} FROM partners WHERE id = ? LIMIT 1`,
      [id]
    );

    return res.json({
      success: true,
      message: 'Partenaire mis à jour avec succès',
      data: rows[0]
    });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur mise à jour partenaire:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Générer un QR code pour un partenaire (admin).
 */
async function generatePartnerQRCode(req, res) {
  const connection = await getPool().getConnection();
  const { id } = req.params;
  const { identifiant, expireLe } = req.body || {};

  try {
    const { user } = req;
    if (!['super_admin', 'administrateur'].includes(user.role)) {
      throw new GreenRewardsError('Droits insuffisants', 403);
    }

    const [partner] = await connection.query(
      'SELECT * FROM partners WHERE id = ? LIMIT 1',
      [id]
    );
    if (partner.length === 0) {
      return res.status(404).json({ success: false, message: 'Partenaire introuvable' });
    }

    const safeIdentifiant = String(identifiant || `partner-${id}`).trim().slice(0, 100);
    if (!safeIdentifiant) {
      throw new GreenRewardsError('Identifiant du QR code requis', 400);
    }

    let expireDate = null;
    if (expireLe) {
      const parsed = new Date(expireLe);
      if (Number.isNaN(parsed.getTime())) {
        throw new GreenRewardsError('Date d’expiration invalide', 400);
      }
      expireDate = parsed;
    }

    const qrCodeId = generateId('QR');
    const qrCodeUrl = `/qrcodes/partner-${qrCodeId}.png`;

    try {
      await connection.query(
        `INSERT INTO partner_qrcodes
           (id, partner_id, qr_code_url, qr_code_identifiant, actif, expire_le)
         VALUES (?, ?, ?, ?, 1, ?)`,
        [qrCodeId, id, qrCodeUrl, safeIdentifiant, expireDate]
      );
    } catch (error) {
      if (error && error.code === 'ER_DUP_ENTRY') {
        throw new GreenRewardsError('Cet identifiant de QR code existe déjà', 409);
      }
      throw error;
    }

    const [newQRCode] = await connection.query(
      'SELECT * FROM partner_qrcodes WHERE id = ? LIMIT 1',
      [qrCodeId]
    );

    return res.status(201).json({
      success: true,
      message: 'QR code généré avec succès',
      data: newQRCode[0]
    });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur génération QR code:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

/**
 * Obtenir les QR codes d'un partenaire.
 */
async function getPartnerQRCodes(req, res) {
  const connection = await getPool().getConnection();
  const { id } = req.params;

  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Droits insuffisants' });
    }
    const [partner] = await connection.query('SELECT id FROM partners WHERE id = ? LIMIT 1', [id]);
    if (partner.length === 0) {
      return res.status(404).json({ success: false, message: 'Partenaire introuvable' });
    }

    const [qrcodes] = await connection.query(
      'SELECT * FROM partner_qrcodes WHERE partner_id = ? ORDER BY created_at DESC',
      [id]
    );

    return res.json({
      success: true,
      data: qrcodes.map((qr) => ({
        ...qr,
        expire_le: qr.expire_le || null,
        actif: Boolean(qr.actif)
      }))
    });
  } catch (error) {
    console.error('Erreur récupération QR codes:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
}

module.exports = {
  getAllPartners,
  getPartnerById,
  createPartner,
  updatePartner,
  generatePartnerQRCode,
  getPartnerQRCodes
};
