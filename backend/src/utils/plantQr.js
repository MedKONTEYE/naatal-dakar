const { generateId } = require('./greenRewards');

const getPublicBaseUrl = () => {
  const configured = String(
    process.env.PUBLIC_APP_URL ||
      process.env.APP_PUBLIC_URL ||
      String(process.env.CORS_ORIGIN || '').split(',')[0] ||
      ''
  )
    .trim()
    .replace(/\/+$/, '');
  return configured || 'http://localhost:5173';
};

const buildPlantQrUrl = (identifier) =>
  `${getPublicBaseUrl()}/p/${encodeURIComponent(identifier)}`;

const plantPrefixForCategory = (category) =>
  ['arbre', 'arbuste'].includes(String(category || '').toLowerCase()) ? 'ARB' : 'PLT';

/**
 * Génère un identifiant permanent et unique (NTD-ARB-000001 / NTD-PLT-000001).
 * Doit être appelé dans une transaction SQL : la ligne de séquence est verrouillée
 * par SELECT ... FOR UPDATE pour éviter toute collision entre requêtes simultanées.
 */
const generatePlantCode = async (db, category) => {
  const prefix = plantPrefixForCategory(category);
  await db.query(
    'INSERT IGNORE INTO plant_sequences (prefix, last_value) VALUES (?, 0)',
    [prefix]
  );
  const [rows] = await db.query(
    'SELECT last_value FROM plant_sequences WHERE prefix = ? LIMIT 1 FOR UPDATE',
    [prefix]
  );
  const next = Number(rows[0]?.last_value || 0) + 1;
  await db.query(
    'UPDATE plant_sequences SET last_value = ? WHERE prefix = ?',
    [next, prefix]
  );
  return `NTD-${prefix}-${String(next).padStart(6, '0')}`;
};

const ensurePlantQr = async (db, { plantId, identifiant, creePar = null }) => {
  const baseCode = String(identifiant || plantId).trim();

  // Un seul QR code actif par plante. S'il en existe déjà un, on le conserve.
  const [active] = await db.query(
    'SELECT * FROM plant_qrcodes WHERE plant_id = ? AND actif = 1 ORDER BY created_at DESC LIMIT 1',
    [plantId]
  );
  if (active.length > 0) return active[0];

  // Un identifiant déjà utilisé (même désactivé) n'est jamais réattribué :
  // on crée un nouvel identifiant suffixé et une nouvelle URL publique.
  let candidate = baseCode;
  let suffix = 1;
  while (suffix <= 100) {
    const [existing] = await db.query(
      'SELECT id FROM plant_qrcodes WHERE identifiant = ? LIMIT 1',
      [candidate]
    );
    if (existing.length === 0) break;
    suffix += 1;
    candidate = `${baseCode}-R${suffix}`;
  }
  if (suffix > 100) {
    throw new Error('Impossible de générer un identifiant de QR code unique');
  }

  const qrId = generateId('PQR', 4);
  const qrUrl = buildPlantQrUrl(candidate);
  await db.query(
    `INSERT INTO plant_qrcodes (id, plant_id, identifiant, qr_url, actif, cree_par)
     VALUES (?, ?, ?, ?, 1, ?)`,
    [qrId, plantId, candidate, qrUrl, creePar]
  );
  await db.query('UPDATE arbres SET qr_code_url = ? WHERE id = ?', [qrUrl, plantId]);
  const [rows] = await db.query('SELECT * FROM plant_qrcodes WHERE id = ? LIMIT 1', [qrId]);
  return rows[0];
};

const deactivatePlantQr = async (db, plantId, identifiant = null) => {
  if (identifiant) {
    await db.query(
      `UPDATE plant_qrcodes
          SET actif = 0, desactive_le = NOW()
        WHERE plant_id = ? AND identifiant = ? AND actif = 1`,
      [plantId, identifiant]
    );
  } else {
    await db.query(
      `UPDATE plant_qrcodes
          SET actif = 0, desactive_le = NOW()
        WHERE plant_id = ? AND actif = 1`,
      [plantId]
    );
  }
};

const getActivePlantQr = async (db, plantId) => {
  const [rows] = await db.query(
    `SELECT * FROM plant_qrcodes
      WHERE plant_id = ? AND actif = 1
      ORDER BY created_at DESC LIMIT 1`,
    [plantId]
  );
  return rows[0] || null;
};

const regeneratePlantQr = async (db, { plantId, baseIdentifiant, creePar = null }) => {
  await deactivatePlantQr(db, plantId);
  return ensurePlantQr(db, {
    plantId,
    identifiant: baseIdentifiant || plantId,
    creePar
  });
};

module.exports = {
  getPublicBaseUrl,
  buildPlantQrUrl,
  plantPrefixForCategory,
  generatePlantCode,
  ensurePlantQr,
  deactivatePlantQr,
  getActivePlantQr,
  regeneratePlantQr
};
