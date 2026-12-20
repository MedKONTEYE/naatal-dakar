const { getPool } = require('../config/db');
const {
  PLANT_CATEGORIES,
  PLANT_LIFE_STATUSES,
  PLANT_PUBLICATION_STATUSES,
  INTERVENTION_TYPES,
  GreenRewardsError,
  generateId,
  getRewardsConfig,
  ensureWallet,
  creditWallet
} = require('../utils/greenRewards');
const {
  generatePlantCode,
  ensurePlantQr,
  deactivatePlantQr,
  getActivePlantQr,
  regeneratePlantQr,
  buildPlantQrUrl
} = require('../utils/plantQr');
const {
  uploadUrlFromFile,
  hashUploadedUrl,
  hashFile,
  isAllowedImageFile
} = require('../middleware/upload');

const PLANT_SELECT = `
  SELECT a.*, u.nom AS createur_nom,
         (SELECT COUNT(*) FROM tree_interventions ti
           WHERE ti.arbre_id = a.id AND ti.statut = 'valide') AS interventions_validees,
         (SELECT COALESCE(SUM(ti.points_accordes), 0) FROM tree_interventions ti
           WHERE ti.arbre_id = a.id AND ti.statut = 'valide') AS points_generes,
         (SELECT COUNT(*) FROM plant_followers pf WHERE pf.plant_id = a.id) AS abonnes,
         (SELECT COUNT(*) FROM plant_photos pp WHERE pp.plant_id = a.id) AS photos_count,
         (SELECT MAX(ti.date_intervention) FROM tree_interventions ti
           WHERE ti.arbre_id = a.id AND ti.statut = 'valide') AS derniere_intervention,
         (SELECT COUNT(*) FROM tree_interventions ti
           WHERE ti.arbre_id = a.id AND ti.statut = 'en_attente') AS interventions_en_attente,
         (SELECT COUNT(*) FROM tree_interventions ti
           WHERE ti.arbre_id = a.id AND ti.type_intervention = 'signalement'
             AND ti.statut = 'en_attente') AS alertes_actives
    FROM arbres a
    LEFT JOIN utilisateurs u ON u.email = a.cree_par
`;

const parseJson = (value, fallback = null) => {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
};

const normalizeCoord = (value) => {
  if (value === null || value === undefined || value === '') return null;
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
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return [lat, lng];
    }
    return null;
  }
  if (typeof candidate === 'object') {
    const lat = Number(candidate.lat ?? candidate.latitude);
    const lng = Number(candidate.lng ?? candidate.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return [lat, lng];
    }
  }
  return null;
};

const cleanText = (value, field, { min = 0, max = 500, required = false, fallback = '' } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) throw new GreenRewardsError(`${field} est requis`, 400);
    return fallback;
  }
  if (typeof value !== 'string') throw new GreenRewardsError(`${field} doit être un texte`, 400);
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (/<[^>]*>/.test(cleaned)) throw new GreenRewardsError(`${field} ne doit pas contenir de balises HTML`, 400);
  if (cleaned.length < min) throw new GreenRewardsError(`${field} doit contenir au moins ${min} caractère(s)`, 400);
  if (cleaned.length > max) throw new GreenRewardsError(`${field} ne doit pas dépasser ${max} caractères`, 400);
  return cleaned;
};

const cleanOptionalNumber = (value, field, { min = 0, max = 1000000, integer = false } = {}) => {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new GreenRewardsError(`${field} invalide`, 400);
  }
  return integer ? Math.round(parsed) : Math.round(parsed * 100) / 100;
};

const cleanDate = (value, field, { required = false, fallback = null } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) throw new GreenRewardsError(`${field} est requis`, 400);
    return fallback;
  }
  const text = String(value).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new GreenRewardsError(`${field} doit être au format AAAA-MM-JJ`, 400);
  }
  const date = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) {
    throw new GreenRewardsError(`${field} invalide`, 400);
  }
  return text;
};

const cleanUrl = (value, field = 'Photo') => {
  if (value === undefined || value === null || value === '') return null;
  const cleaned = String(value).trim();
  if (cleaned.length > 500) throw new GreenRewardsError(`${field} est trop longue`, 400);
  if (!/^(\/uploads\/|https?:\/\/)/i.test(cleaned)) {
    throw new GreenRewardsError(`${field} invalide`, 400);
  }
  return cleaned;
};

const anonymizeName = (name) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Citoyen engagé';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
};

const etatFromLifeStatus = (statutVie, fallback = '') => {
  if (['jeune_pousse', 'en_croissance', 'adulte'].includes(statutVie)) return 'bon';
  if (statutVie === 'malade') return 'moyen';
  if (statutVie === 'degrade') return 'faible';
  return fallback || '';
};

const mapPlant = (row, { includePrivate = false } = {}) => {
  const coord = normalizeCoord(row.coord);
  const photosCount = Number(row.photos_count || 0);
  return {
    id: row.id,
    code: row.code || row.id,
    espece_id: row.espece_id || null,
    nom_commun: row.espece || '',
    nom_scientifique: row.nom_scientifique || '',
    famille_botanique: row.famille_botanique || '',
    categorie: row.categorie || 'arbre',
    description: row.description || '',
    photo_url: row.photo_url || null,
    date_plantation: row.date_plantation || null,
    site: row.site || '',
    quartier: row.quartier || '',
    adresse: row.adresse || '',
    coord,
    localisation: {
      quartier: row.quartier || '',
      adresse: row.adresse || '',
      coordonnees: coord ? { lat: coord[0], lng: coord[1] } : null,
      lien_carte: coord
        ? `https://www.openstreetmap.org/?mlat=${coord[0]}&mlon=${coord[1]}#map=18/${coord[0]}/${coord[1]}`
        : null
    },
    hauteur: row.hauteur === null || row.hauteur === undefined ? null : Number(row.hauteur),
    diametre_tronc: row.diametre_tronc === null || row.diametre_tronc === undefined ? null : Number(row.diametre_tronc),
    etat: row.etat || '',
    statut_vie: row.statut_vie || 'jeune_pousse',
    statut_publication: row.statut_publication || 'en_attente',
    entretien: row.entretien || '',
    responsable: includePrivate ? row.responsable || '' : '',
    dernier_entretien: row.dernier_entretien || null,
    derniere_intervention: row.derniere_intervention || row.dernier_entretien || null,
    notes: row.notes || '',
    cree_par: includePrivate ? row.cree_par || null : undefined,
    createur_nom: includePrivate ? row.createur_nom || '' : anonymizeName(row.createur_nom),
    valide_par: includePrivate ? row.valide_par || null : undefined,
    date_validation: includePrivate ? row.date_validation || null : undefined,
    motif_refus: includePrivate ? row.motif_refus || null : undefined,
    qr_code_url: row.qr_code_url || buildPlantQrUrl(row.id),
    interventions_validees: Number(row.interventions_validees || 0),
    interventions_en_attente: Number(row.interventions_en_attente || 0),
    points_generes: Number(row.points_generes || 0),
    abonnes: Number(row.abonnes || 0),
    photos_count: photosCount,
    alertes_actives: Number(row.alertes_actives || 0),
    created_at: row.created_at || null,
    updated_at: row.updated_at || null
  };
};

const getPlantRow = async (db, identifier, { lock = false } = {}) => {
  const value = String(identifier || '').trim();
  const [rows] = await db.query(
    `SELECT a.* FROM arbres a WHERE a.id = ? OR a.code = ? LIMIT 1${lock ? ' FOR UPDATE' : ''}`,
    [value, value]
  );
  return rows[0] || null;
};

const getPlantDetails = async (
  db,
  identifier,
  { publicOnly = false, user = null, includePrivate = false } = {}
) => {
  const value = String(identifier || '').trim();
  const [rows] = await db.query(
    `${PLANT_SELECT}
      WHERE (a.id = ? OR a.code = ?)
      ${publicOnly ? "AND a.statut_publication = 'publie'" : ''}
      LIMIT 1`,
    [value, value]
  );
  if (rows.length === 0) return null;
  const row = rows[0];
  const plant = mapPlant(row, { includePrivate });

  const [photos] = await db.query(
    `SELECT id, plant_id, url, legende, type, uploaded_by, created_at
       FROM plant_photos WHERE plant_id = ? ORDER BY created_at ASC, id ASC`,
    [plant.id]
  );
  const [interventions] = await db.query(
    `SELECT ti.id, ti.arbre_id, ti.utilisateur_email, ti.type_intervention, ti.points_accordes,
            ti.date_intervention, ti.heure_intervention, ti.description, ti.photo_proof_url,
            ti.photo_avant_url, ti.photo_apres_url, ti.coord_gps, ti.distance_metres,
            ti.verification_notes, ti.statut, ti.date_validation, ti.valide_par, ti.motif_refus,
            ti.source, ti.created_at, u.nom AS utilisateur_nom
       FROM tree_interventions ti
       LEFT JOIN utilisateurs u ON u.email = ti.utilisateur_email
      WHERE ti.arbre_id = ?
      ORDER BY ti.created_at DESC, ti.id DESC`,
    [plant.id]
  );
  const [history] = await db.query(
    `SELECT id, plant_id, ancien_statut, nouveau_statut, motif, modifie_par, created_at
       FROM plant_status_history WHERE plant_id = ? ORDER BY created_at ASC, id ASC`,
    [plant.id]
  );
  const [qrRows] = await db.query(
    `SELECT id, plant_id, identifiant, qr_url, actif, desactive_le, created_at
       FROM plant_qrcodes WHERE plant_id = ? ORDER BY created_at DESC`,
    [plant.id]
  );
  const activeQr = qrRows.find((item) => Boolean(Number(item.actif))) || null;
  let isFollowing = false;
  if (user?.email) {
    const [followRows] = await db.query(
      'SELECT 1 FROM plant_followers WHERE plant_id = ? AND utilisateur_email = ? LIMIT 1',
      [plant.id, user.email]
    );
    isFollowing = followRows.length > 0;
  }

  const visibleInterventions = interventions.filter(
    (item) => includePrivate || item.statut !== 'en_attente'
  );
  const contributorsMap = new Map();
  visibleInterventions.forEach((item) => {
    if (!item.utilisateur_email) return;
    const label = anonymizeName(item.utilisateur_nom);
    if (!contributorsMap.has(item.utilisateur_email)) {
      contributorsMap.set(item.utilisateur_email, {
        label,
        interventions: 0,
        points: 0
      });
    }
    const entry = contributorsMap.get(item.utilisateur_email);
    entry.interventions += 1;
    entry.points += Number(item.points_accordes || 0);
  });

  return {
    ...plant,
    cree_par: publicOnly ? undefined : plant.cree_par,
    createur_nom: publicOnly ? anonymizeName(row.createur_nom) : plant.createur_nom,
    valide_par: publicOnly ? undefined : plant.valide_par,
    responsable: publicOnly ? undefined : plant.responsable,
    photos: photos.map((photo) => ({
      ...photo,
      uploaded_by: includePrivate ? photo.uploaded_by : undefined
    })),
    interventions: visibleInterventions
      .map((item) => ({
      id: item.id,
      arbre_id: item.arbre_id,
      type_intervention: item.type_intervention,
      type_label: INTERVENTION_TYPES[item.type_intervention]?.label || item.type_intervention,
      points_accordes: Number(item.points_accordes || 0),
      date_intervention: item.date_intervention,
      heure_intervention: item.heure_intervention,
      description: item.description || '',
      photo_proof_url: includePrivate ? item.photo_proof_url || null : undefined,
      photo_avant_url: includePrivate ? item.photo_avant_url || null : undefined,
      photo_apres_url: includePrivate ? item.photo_apres_url || null : undefined,
      coord_gps: includePrivate ? parseJson(item.coord_gps, null) : undefined,
      distance_metres: includePrivate
        ? item.distance_metres === null || item.distance_metres === undefined
          ? null
          : Number(item.distance_metres)
        : undefined,
      verification_notes: includePrivate ? item.verification_notes : undefined,
      statut: item.statut,
      date_validation: item.date_validation,
      valide_par: includePrivate ? item.valide_par : undefined,
      motif_refus: item.motif_refus || null,
      source: item.source || 'qr',
      created_at: item.created_at,
      utilisateur_email: includePrivate ? item.utilisateur_email : undefined,
      contributeur: anonymizeName(item.utilisateur_nom)
    })),
    historique_statuts: history.map((item) =>
      includePrivate
        ? item
        : { ...item, modifie_par: undefined }
    ),
    qr_codes: qrRows.map((qr) => ({
      ...qr,
      actif: Boolean(Number(qr.actif))
    })),
    qr: activeQr ? { ...activeQr, actif: true } : null,
    qr_actif: Boolean(activeQr),
    contributeurs: [...contributorsMap.values()],
    is_following: isFollowing,
    is_owner: Boolean(user?.email && plant.cree_par === user.email),
    can_manage: Boolean(
      user &&
        (plant.cree_par === user.email || ['super_admin', 'administrateur'].includes(user.role))
    ),
    peut_participer: Boolean(
      user?.email &&
        plant.statut_publication === 'publie' &&
        !['supprime'].includes(plant.statut_vie)
    )
  };
};

const listPlants = async (req, res) => {
  const connection = await getPool().getConnection();
  const { user } = req;
  const isAdmin = ['super_admin', 'administrateur', 'gestionnaire'].includes(user.role);
  const scope = String(req.query.scope || 'public').toLowerCase();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 24));
  const offset = (page - 1) * limit;

  try {
    const where = ['1 = 1'];
    const params = [];

    if (scope === 'mine') {
      where.push(`(a.cree_par = ? OR EXISTS (
        SELECT 1 FROM tree_interventions ti
         WHERE ti.arbre_id = a.id AND ti.utilisateur_email = ?
      ) OR EXISTS (
        SELECT 1 FROM plant_followers pf
         WHERE pf.plant_id = a.id AND pf.utilisateur_email = ?
      ))`);
      params.push(user.email, user.email, user.email);
    } else if (scope === 'following') {
      where.push(`EXISTS (
        SELECT 1 FROM plant_followers pf
         WHERE pf.plant_id = a.id AND pf.utilisateur_email = ?
      )`);
      params.push(user.email);
    } else if (scope === 'all') {
      if (!isAdmin) where.push("a.statut_publication = 'publie'");
    } else {
      where.push("a.statut_publication = 'publie'");
    }

    if (req.query.statut_publication && (isAdmin || scope === 'mine')) {
      if (PLANT_PUBLICATION_STATUSES.includes(req.query.statut_publication)) {
        where.push('a.statut_publication = ?');
        params.push(req.query.statut_publication);
      }
    }
    if (req.query.categorie && PLANT_CATEGORIES.includes(req.query.categorie)) {
      where.push('a.categorie = ?');
      params.push(req.query.categorie);
    }
    if (req.query.statut_vie && PLANT_LIFE_STATUSES.includes(req.query.statut_vie)) {
      where.push('a.statut_vie = ?');
      params.push(req.query.statut_vie);
    }
    if (req.query.quartier) {
      where.push('a.quartier = ?');
      params.push(String(req.query.quartier).trim().slice(0, 150));
    }
    if (req.query.search) {
      const search = `%${String(req.query.search).trim().slice(0, 100)}%`;
      where.push('(a.espece LIKE ? OR a.nom_scientifique LIKE ? OR a.code LIKE ? OR a.quartier LIKE ? OR a.description LIKE ?)');
      params.push(search, search, search, search, search);
    }

    const whereSql = where.join(' AND ');
    const [countRows] = await connection.query(
      `SELECT COUNT(*) AS total FROM arbres a WHERE ${whereSql}`,
      params
    );
    const [rows] = await connection.query(
      `${PLANT_SELECT}
        WHERE ${whereSql}
        ORDER BY a.created_at DESC, a.id DESC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return res.json({
      success: true,
      data: rows.map((row) => mapPlant(row, { includePrivate: isAdmin })),
      total: Number(countRows[0]?.total || 0),
      page,
      limit,
      totalPages: Math.ceil(Number(countRows[0]?.total || 0) / limit)
    });
  } catch (error) {
    console.error('Erreur liste plantes:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const getPublicPlant = async (req, res) => {
  const connection = await getPool().getConnection();
  try {
    const identifier = String(req.params.identifier || '').trim();
    if (!identifier) {
      return res.status(404).json({ success: false, message: 'Plante introuvable' });
    }

    // Un identifiant de QR code désactivé ne doit plus ouvrir la fiche :
    // l'historique reste consultable par l'administration, pas par l'ancien QR.
    const [qrRows] = await connection.query(
      'SELECT * FROM plant_qrcodes WHERE identifiant = ? LIMIT 1',
      [identifier]
    );
    if (qrRows.length > 0 && !Number(qrRows[0].actif)) {
      return res.status(410).json({
        success: false,
        message: 'Ce QR code a été désactivé. Contactez l’administration Naatal Dakar si nécessaire.'
      });
    }

    const plantIdentifier = qrRows.length > 0 ? qrRows[0].plant_id : identifier;
    const existing = await getPlantRow(connection, plantIdentifier);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Plante introuvable' });
    }
    if (existing.statut_vie === 'supprime') {
      return res.status(410).json({
        success: false,
        message: 'Cette fiche a été supprimée. Son historique est conservé par l’administration.'
      });
    }
    const details = await getPlantDetails(connection, existing.id, { publicOnly: true });
    if (!details) {
      return res.status(404).json({
        success: false,
        message: 'Cette plante n’est pas encore publiée ou n’existe pas.'
      });
    }
    return res.json({
      success: true,
      data: {
        ...details,
        qr_scanne: qrRows[0]
          ? {
              identifiant: qrRows[0].identifiant,
              qr_url: qrRows[0].qr_url,
              actif: Boolean(Number(qrRows[0].actif)),
              created_at: qrRows[0].created_at
            }
          : null
      }
    });
  } catch (error) {
    console.error('Erreur fiche publique plante:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const getPlant = async (req, res) => {
  const connection = await getPool().getConnection();
  try {
    const existing = await getPlantRow(connection, req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Plante introuvable' });
    }
    const isAdmin = ['super_admin', 'administrateur', 'gestionnaire'].includes(req.user.role);
    if (
      existing.statut_publication !== 'publie' &&
      existing.cree_par !== req.user.email &&
      !isAdmin
    ) {
      return res.status(403).json({ success: false, message: 'Accès non autorisé à cette fiche' });
    }
    const details = await getPlantDetails(connection, req.params.id, {
      user: req.user,
      includePrivate: isAdmin || existing.cree_par === req.user.email
    });
    return res.json({ success: true, data: details });
  } catch (error) {
    console.error('Erreur fiche plante:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const getPlantStats = async (req, res) => {
  const connection = await getPool().getConnection();
  try {
    const [[totals]] = await connection.query(
      `SELECT COUNT(*) AS total_plantes,
              SUM(statut_publication = 'publie') AS total_publiees,
              SUM(categorie IN ('arbre', 'arbuste')) AS total_arbres,
              SUM(statut_publication = 'en_attente') AS plantes_en_attente,
              SUM(statut_vie IN ('mort', 'deplace', 'supprime')) AS plantes_inactives
         FROM arbres`
    );
    const [[interventions]] = await connection.query(
      `SELECT SUM(statut = 'valide') AS validees,
              SUM(statut = 'en_attente') AS en_attente,
              SUM(statut = 'refuse') AS refusees,
              COALESCE(SUM(CASE WHEN statut = 'valide' THEN points_accordes ELSE 0 END), 0) AS points_distribues
         FROM tree_interventions`
    );
    const [[participants]] = await connection.query(
      `SELECT COUNT(DISTINCT email) AS total FROM (
         SELECT cree_par AS email FROM arbres WHERE cree_par IS NOT NULL
         UNION
         SELECT utilisateur_email AS email FROM tree_interventions
       ) AS participants`
    );
    const [[entretenus]] = await connection.query(
      `SELECT COUNT(DISTINCT arbre_id) AS total
         FROM tree_interventions
        WHERE statut = 'valide'
          AND type_intervention IN ('arroser', 'entretien', 'compost', 'protection', 'reboisement')`
    );
    const [[alertes]] = await connection.query(
      `SELECT COUNT(*) AS total FROM tree_interventions
        WHERE type_intervention = 'signalement' AND statut = 'en_attente'`
    );
    const [parCategorie] = await connection.query(
      `SELECT categorie, COUNT(*) AS total FROM arbres GROUP BY categorie ORDER BY total DESC`
    );
    const [parQuartier] = await connection.query(
      `SELECT COALESCE(NULLIF(quartier, ''), 'Non renseigné') AS quartier, COUNT(*) AS total
         FROM arbres GROUP BY quartier ORDER BY total DESC LIMIT 20`
    );
    const [carte] = await connection.query(
      `SELECT id, code, espece AS nom_commun, categorie, quartier, coord, photo_url, statut_vie,
              statut_publication, date_plantation
         FROM arbres
        WHERE statut_publication = 'publie' AND coord IS NOT NULL
        ORDER BY created_at DESC LIMIT 500`
    );
    const [recentes] = await connection.query(
      `${PLANT_SELECT}
        WHERE a.statut_publication = 'publie'
        ORDER BY a.created_at DESC LIMIT 6`
    );

    return res.json({
      success: true,
      data: {
        total_plantes: Number(totals.total_plantes || 0),
        total_publiees: Number(totals.total_publiees || 0),
        total_arbres: Number(totals.total_arbres || 0),
        plantes_en_attente: Number(totals.plantes_en_attente || 0),
        plantes_inactives: Number(totals.plantes_inactives || 0),
        arbres_entretenus: Number(entretenus.total || 0),
        interventions_validees: Number(interventions.validees || 0),
        interventions_en_attente: Number(interventions.en_attente || 0),
        interventions_refusees: Number(interventions.refusees || 0),
        points_distribues: Number(interventions.points_distribues || 0),
        participants: Number(participants.total || 0),
        alertes_actives: Number(alertes.total || 0),
        repartition_categories: parCategorie.map((item) => ({
          categorie: item.categorie,
          total: Number(item.total)
        })),
        repartition_quartiers: parQuartier.map((item) => ({
          quartier: item.quartier,
          total: Number(item.total)
        })),
        carte: carte.map((item) => ({
          ...item,
          coord: normalizeCoord(item.coord)
        })),
        recentes: recentes.map((row) => mapPlant(row, { includePrivate: false }))
      }
    });
  } catch (error) {
    console.error('Erreur statistiques plantes:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const resolveOrCreateSpecies = async (connection, payload, user) => {
  const especeId = payload.espece_id ? String(payload.espece_id).trim().slice(0, 50) : '';
  if (especeId) {
    const [rows] = await connection.query(
      'SELECT * FROM especes_botaniques WHERE id = ? AND actif = 1 LIMIT 1',
      [especeId]
    );
    if (rows.length === 0) {
      throw new GreenRewardsError('Espèce botanique introuvable dans le catalogue', 400);
    }
    return rows[0];
  }

  const nomCommun = cleanText(payload.nom_commun || payload.espece, 'Nom commun', {
    min: 2,
    max: 150,
    required: true
  });
  const [existing] = await connection.query(
    'SELECT * FROM especes_botaniques WHERE LOWER(nom_commun) = LOWER(?) LIMIT 1',
    [nomCommun]
  );
  if (existing.length > 0) return existing[0];

  const id = generateId('ESP', 3);
  await connection.query(
    `INSERT INTO especes_botaniques
       (id, nom_commun, nom_scientifique, famille_botanique, categorie, description, photo_url, actif, cree_par)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      id,
      nomCommun,
      cleanText(payload.nom_scientifique, 'Nom scientifique', { max: 200 }),
      cleanText(payload.famille_botanique, 'Famille botanique', { max: 150 }),
      PLANT_CATEGORIES.includes(payload.categorie) ? payload.categorie : 'arbre',
      cleanText(payload.description, 'Description', { max: 3000 }),
      cleanUrl(payload.photo_url, 'Photo de l’espèce'),
      user.email
    ]
  );
  const [rows] = await connection.query('SELECT * FROM especes_botaniques WHERE id = ? LIMIT 1', [id]);
  return rows[0];
};

const validatePlantationIntervention = async (connection, { plantId, plant, validatedBy }) => {
  const [rows] = await connection.query(
    `SELECT * FROM tree_interventions
      WHERE arbre_id = ? AND type_intervention = 'plantation' AND statut = 'en_attente'
      ORDER BY created_at ASC LIMIT 1 FOR UPDATE`,
    [plantId]
  );
  if (rows.length === 0) return { points: 0, interventionId: null };
  const intervention = rows[0];
  const points = Number(intervention.points_accordes || 0);

  await connection.query(
    `UPDATE tree_interventions
        SET statut = 'valide', date_validation = CURDATE(), valide_par = ?, motif_refus = NULL
      WHERE id = ?`,
    [validatedBy, intervention.id]
  );

  if (points > 0) {
    await creditWallet(connection, {
      email: intervention.utilisateur_email,
      points,
      raison: `Nouvelle plante validée — ${plant.espece || plant.code}`,
      referenceId: plantId
    });
  }
  return { points, interventionId: intervention.id };
};

const createPlant = async (req, res) => {
  const connection = await getPool().getConnection();
  const { user } = req;
  const body = req.body || {};

  try {
    await connection.beginTransaction();

    const species = await resolveOrCreateSpecies(connection, body, user);
    const nomCommun = species.nom_commun;
    const nomScientifique = cleanText(
      body.nom_scientifique || species.nom_scientifique,
      'Nom scientifique',
      { max: 200 }
    );
    const famille = cleanText(
      body.famille_botanique || species.famille_botanique,
      'Famille botanique',
      { max: 150 }
    );
    const categorie = PLANT_CATEGORIES.includes(body.categorie)
      ? body.categorie
      : species.categorie || 'arbre';
    const statutVie = PLANT_LIFE_STATUSES.includes(body.statut_vie)
      ? body.statut_vie
      : 'jeune_pousse';
    const description = cleanText(body.description, 'Description', { max: 3000 });
    const quartier = cleanText(body.quartier, 'Quartier', { min: 2, max: 150, required: true });
    const adresse = cleanText(body.adresse, 'Adresse', { max: 255 });
    const notes = cleanText(body.notes || body.informations_complementaires, 'Informations complémentaires', {
      max: 3000
    });
    const datePlantation = cleanDate(body.date_plantation, 'Date de plantation', {
      fallback: new Date().toISOString().slice(0, 10)
    });
    const coord = normalizeCoord(body.coord || body.coord_gps || body.localisation);
    if ((body.coord || body.coord_gps || body.localisation) && !coord) {
      throw new GreenRewardsError('Coordonnées GPS invalides', 400);
    }
    const photoUrl = cleanUrl(body.photo_url, 'Photo');
    const hauteur = cleanOptionalNumber(body.hauteur, 'Hauteur', { min: 0, max: 200 });
    const diametre = cleanOptionalNumber(body.diametre_tronc, 'Diamètre du tronc', {
      min: 0,
      max: 10000,
      integer: true
    });

    const isAdmin = ['super_admin', 'administrateur'].includes(user.role);
    const statutPublication = isAdmin ? 'publie' : 'en_attente';
    const code = await generatePlantCode(connection, categorie);
    const config = await getRewardsConfig(connection);
    const pointsPlantation = Number(config.plantation_arbre || 0);

    await connection.query(
      `INSERT INTO arbres
         (id, code, espece_id, espece, nom_scientifique, famille_botanique, categorie,
          site, quartier, adresse, coord, date_plantation, hauteur, diametre_tronc, etat,
          statut_vie, description, photo_url, entretien, responsable, dernier_entretien, notes,
          statut_publication, cree_par, valide_par, date_validation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?)`,
      [
        code,
        code,
        species.id,
        nomCommun,
        nomScientifique,
        famille,
        categorie,
        quartier,
        quartier,
        adresse,
        coord ? JSON.stringify(coord) : null,
        datePlantation,
        hauteur,
        diametre,
        etatFromLifeStatus(statutVie),
        statutVie,
        description,
        photoUrl,
        'a_faire',
        user.nom || '',
        notes,
        statutPublication,
        user.email,
        isAdmin ? user.email : null,
        isAdmin ? new Date() : null
      ]
    );

    if (photoUrl) {
      await connection.query(
        `INSERT INTO plant_photos (id, plant_id, url, legende, type, uploaded_by)
         VALUES (?, ?, ?, ?, 'initiale', ?)`,
        [generateId('PPH', 3), code, photoUrl, 'Photo initiale de la plante', user.email]
      );
    }

    await connection.query(
      `INSERT INTO plant_status_history
         (id, plant_id, ancien_statut, nouveau_statut, motif, modifie_par)
       VALUES (?, ?, NULL, ?, ?, ?)`,
      [
        generateId('PSH', 3),
        code,
        statutPublication,
        isAdmin ? 'Création par un administrateur' : 'Soumission à validation',
        user.email
      ]
    );

    await ensurePlantQr(connection, {
      plantId: code,
      identifiant: code,
      creePar: user.email
    });

    await ensureWallet(connection, user.email);
    const interventionId = generateId('INT', 4);
    await connection.query(
      `INSERT INTO tree_interventions
         (id, utilisateur_email, arbre_id, type_intervention, points_accordes,
          date_intervention, heure_intervention, coord_gps, description, source, statut, created_at)
       VALUES (?, ?, ?, 'plantation', ?, ?, ?, ?, ?, 'enregistrement', 'en_attente', NOW())`,
      [
        interventionId,
        user.email,
        code,
        pointsPlantation,
        datePlantation,
        new Date().toTimeString().slice(0, 8),
        coord ? JSON.stringify(coord) : null,
        `Enregistrement de la plante « ${nomCommun} »`
      ]
    );

    let pointsCredites = 0;
    if (isAdmin) {
      const result = await validatePlantationIntervention(connection, {
        plantId: code,
        plant: { espece: nomCommun, code },
        validatedBy: user.email
      });
      pointsCredites = result.points;
    }

    await connection.commit();

    const details = await getPlantDetails(connection, code, { user, includePrivate: true });
    return res.status(201).json({
      success: true,
      message: isAdmin
        ? `Plante enregistrée et publiée. QR code ${code} généré automatiquement.`
        : `Plante enregistrée. QR code ${code} généré. Elle sera publiée après validation par un administrateur.`,
      data: details,
      points_credites: pointsCredites
    });
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      // Transaction déjà annulée.
    }
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur création plante:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur lors de l’enregistrement de la plante' });
  } finally {
    connection.release();
  }
};

const updatePlant = async (req, res) => {
  const connection = await getPool().getConnection();
  const { user } = req;
  const body = req.body || {};

  try {
    await connection.beginTransaction();
    const existing = await getPlantRow(connection, req.params.id, { lock: true });
    if (!existing) throw new GreenRewardsError('Plante introuvable', 404);
    const isAdmin = ['super_admin', 'administrateur', 'gestionnaire'].includes(user.role);
    if (existing.cree_par !== user.email && !isAdmin) {
      throw new GreenRewardsError('Droits insuffisants pour modifier cette plante', 403);
    }

    const species = body.espece_id || body.nom_commun || body.espece
      ? await resolveOrCreateSpecies(connection, {
          ...body,
          nom_commun: body.nom_commun || body.espece || existing.espece,
          nom_scientifique: body.nom_scientifique ?? existing.nom_scientifique,
          famille_botanique: body.famille_botanique ?? existing.famille_botanique,
          categorie: body.categorie || existing.categorie
        }, user)
      : null;

    const next = {
      espece: species ? species.nom_commun : cleanText(body.nom_commun || body.espece || existing.espece, 'Nom commun', { min: 2, max: 150, required: true }),
      espece_id: species ? species.id : existing.espece_id,
      nom_scientifique: cleanText(body.nom_scientifique ?? existing.nom_scientifique, 'Nom scientifique', { max: 200 }),
      famille_botanique: cleanText(body.famille_botanique ?? existing.famille_botanique, 'Famille botanique', { max: 150 }),
      categorie: PLANT_CATEGORIES.includes(body.categorie) ? body.categorie : existing.categorie,
      description: cleanText(body.description ?? existing.description, 'Description', { max: 3000 }),
      photo_url: body.photo_url !== undefined ? cleanUrl(body.photo_url, 'Photo') : existing.photo_url,
      date_plantation: body.date_plantation !== undefined
        ? cleanDate(body.date_plantation, 'Date de plantation')
        : existing.date_plantation,
      quartier: cleanText(body.quartier ?? existing.quartier, 'Quartier', { min: 2, max: 150, required: true }),
      adresse: cleanText(body.adresse ?? existing.adresse, 'Adresse', { max: 255 }),
      coord: body.coord !== undefined || body.coord_gps !== undefined
        ? normalizeCoord(body.coord || body.coord_gps)
        : normalizeCoord(existing.coord),
      statut_vie: PLANT_LIFE_STATUSES.includes(body.statut_vie) ? body.statut_vie : existing.statut_vie,
      notes: cleanText(body.notes ?? body.informations_complementaires ?? existing.notes, 'Informations complémentaires', { max: 3000 }),
      hauteur: body.hauteur !== undefined ? cleanOptionalNumber(body.hauteur, 'Hauteur', { min: 0, max: 200 }) : existing.hauteur,
      diametre_tronc: body.diametre_tronc !== undefined
        ? cleanOptionalNumber(body.diametre_tronc, 'Diamètre du tronc', { min: 0, max: 10000, integer: true })
        : existing.diametre_tronc
    };

    await connection.query(
      `UPDATE arbres
          SET espece_id = ?, espece = ?, nom_scientifique = ?, famille_botanique = ?, categorie = ?,
              description = ?, photo_url = ?, date_plantation = ?, quartier = ?, site = ?, adresse = ?,
              coord = ?, statut_vie = ?, etat = ?, notes = ?, hauteur = ?, diametre_tronc = ?
        WHERE id = ?`,
      [
        next.espece_id,
        next.espece,
        next.nom_scientifique,
        next.famille_botanique,
        next.categorie,
        next.description,
        next.photo_url,
        next.date_plantation,
        next.quartier,
        next.quartier,
        next.adresse,
        next.coord ? JSON.stringify(next.coord) : null,
        next.statut_vie,
        etatFromLifeStatus(next.statut_vie, existing.etat || ''),
        next.notes,
        next.hauteur,
        next.diametre_tronc,
        existing.id
      ]
    );

    if (body.photo_url && body.photo_url !== existing.photo_url) {
      await connection.query(
        `INSERT INTO plant_photos (id, plant_id, url, legende, type, uploaded_by)
         VALUES (?, ?, ?, ?, 'suivi', ?)`,
        [generateId('PPH', 3), existing.id, next.photo_url, body.legende_photo || 'Photo de suivi', user.email]
      );
    }
    if (existing.statut_vie !== next.statut_vie) {
      await connection.query(
        `INSERT INTO plant_status_history
           (id, plant_id, ancien_statut, nouveau_statut, motif, modifie_par)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          generateId('PSH', 3),
          existing.id,
          existing.statut_vie,
          next.statut_vie,
          cleanText(body.motif_statut, 'Motif', { max: 255 }) || 'Mise à jour de l’état de la plante',
          user.email
        ]
      );
    }

    await connection.commit();
    const details = await getPlantDetails(connection, existing.id, { user, includePrivate: true });
    return res.json({ success: true, message: 'Plante mise à jour', data: details });
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      // Transaction déjà terminée.
    }
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur mise à jour plante:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const updatePlantStatus = async (req, res) => {
  const connection = await getPool().getConnection();
  const { user } = req;
  const { statut_publication, statut_vie, motif_refus, motif } = req.body || {};

  try {
    if (!['super_admin', 'administrateur'].includes(user.role)) {
      throw new GreenRewardsError('Droits insuffisants pour valider une plante', 403);
    }
    await connection.beginTransaction();
    const existing = await getPlantRow(connection, req.params.id, { lock: true });
    if (!existing) throw new GreenRewardsError('Plante introuvable', 404);

    const nextPublication = statut_publication && PLANT_PUBLICATION_STATUSES.includes(statut_publication)
      ? statut_publication
      : existing.statut_publication;
    const nextLife = statut_vie && PLANT_LIFE_STATUSES.includes(statut_vie)
      ? statut_vie
      : existing.statut_vie;

    if (statut_publication && !PLANT_PUBLICATION_STATUSES.includes(statut_publication)) {
      throw new GreenRewardsError('Statut de publication invalide', 400);
    }
    if (statut_vie && !PLANT_LIFE_STATUSES.includes(statut_vie)) {
      throw new GreenRewardsError('Statut de la plante invalide', 400);
    }

    const updateData = {
      statut_publication: nextPublication,
      statut_vie: nextLife,
      etat: etatFromLifeStatus(nextLife, existing.etat || '')
    };
    if (nextPublication === 'publie') {
      updateData.valide_par = user.email;
      updateData.date_validation = new Date();
      updateData.motif_refus = null;
    } else if (nextPublication === 'refuse') {
      updateData.motif_refus = cleanText(motif_refus || motif, 'Motif de refus', { max: 255 }) || 'Fiche refusée par l’administration';
    } else if (nextPublication === 'archive' || nextLife === 'supprime') {
      updateData.statut_publication = 'archive';
    }
    await connection.query('UPDATE arbres SET ? WHERE id = ?', [updateData, existing.id]);

    if (nextPublication !== existing.statut_publication) {
      await connection.query(
        `INSERT INTO plant_status_history
           (id, plant_id, ancien_statut, nouveau_statut, motif, modifie_par)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          generateId('PSH', 3),
          existing.id,
          existing.statut_publication,
          updateData.statut_publication || nextPublication,
          cleanText(motif || motif_refus, 'Motif', { max: 255 }) || 'Décision administrative',
          user.email
        ]
      );
    }
    if (nextLife !== existing.statut_vie) {
      await connection.query(
        `INSERT INTO plant_status_history
           (id, plant_id, ancien_statut, nouveau_statut, motif, modifie_par)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          generateId('PSH', 3),
          existing.id,
          existing.statut_vie,
          nextLife,
          cleanText(motif || motif_refus, 'Motif', { max: 255 }) || 'Changement d’état de la plante',
          user.email
        ]
      );
    }

    let pointsCredites = 0;
    if (nextPublication === 'publie' && existing.statut_publication !== 'publie') {
      await ensurePlantQr(connection, {
        plantId: existing.id,
        identifiant: existing.code || existing.id,
        creePar: user.email
      });
      const result = await validatePlantationIntervention(connection, {
        plantId: existing.id,
        plant: existing,
        validatedBy: user.email
      });
      pointsCredites = result.points;
    } else if (nextPublication === 'refuse') {
      await connection.query(
        `UPDATE tree_interventions
            SET statut = 'refuse', valide_par = ?, motif_refus = ?, date_validation = NULL
          WHERE arbre_id = ? AND type_intervention = 'plantation' AND statut = 'en_attente'`,
        [user.email, updateData.motif_refus, existing.id]
      );
    } else if (nextPublication === 'archive' || nextLife === 'supprime') {
      await deactivatePlantQr(connection, existing.id);
    }

    await connection.commit();
    const details = await getPlantDetails(connection, existing.id, { user, includePrivate: true });
    return res.json({
      success: true,
      message:
        nextPublication === 'publie'
          ? `Plante validée et publiée.${pointsCredites ? ` ${pointsCredites} points crédités au contributeur.` : ''}`
          : nextPublication === 'refuse'
            ? 'Plante refusée. Le motif est enregistré.'
            : 'Statut de la plante mis à jour.',
      data: details,
      points_credites: pointsCredites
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
    console.error('Erreur statut plante:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const regenerateQrCode = async (req, res) => {
  const connection = await getPool().getConnection();
  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Droits insuffisants' });
    }
    await connection.beginTransaction();
    const existing = await getPlantRow(connection, req.params.id, { lock: true });
    if (!existing) throw new GreenRewardsError('Plante introuvable', 404);

    const qr = await regeneratePlantQr(connection, {
      plantId: existing.id,
      baseIdentifiant: existing.code || existing.id,
      creePar: req.user.email
    });

    await connection.query(
      `INSERT INTO plant_status_history
         (id, plant_id, ancien_statut, nouveau_statut, motif, modifie_par)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        generateId('PSH', 3),
        existing.id,
        existing.statut_publication,
        existing.statut_publication,
        `QR code régénéré (${qr.identifiant})`,
        req.user.email
      ]
    );
    await connection.commit();
    const details = await getPlantDetails(connection, existing.id, {
      user: req.user,
      includePrivate: true
    });
    return res.json({
      success: true,
      message: 'Nouveau QR code généré. L’ancien QR code est désactivé et ne peut plus ouvrir la fiche publique.',
      data: details,
      qr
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
    console.error('Erreur régénération QR:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const deletePlant = async (req, res) => {
  const connection = await getPool().getConnection();
  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Droits insuffisants' });
    }
    await connection.beginTransaction();
    const existing = await getPlantRow(connection, req.params.id, { lock: true });
    if (!existing) throw new GreenRewardsError('Plante introuvable', 404);
    await connection.query(
      `UPDATE arbres
          SET statut_vie = 'supprime', statut_publication = 'archive', motif_refus = ?
        WHERE id = ?`,
      ['Plante supprimée logiquement — historique conservé', existing.id]
    );
    await connection.query(
      `INSERT INTO plant_status_history
         (id, plant_id, ancien_statut, nouveau_statut, motif, modifie_par)
       VALUES (?, ?, ?, 'supprime', ?, ?)`,
      [generateId('PSH', 3), existing.id, existing.statut_vie, 'Suppression logique', req.user.email]
    );
    await deactivatePlantQr(connection, existing.id);
    await connection.commit();
    return res.json({
      success: true,
      message: 'Plante supprimée logiquement. Son historique et ses QR codes restent conservés.'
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
    console.error('Erreur suppression plante:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const followPlant = async (req, res) => {
  const connection = await getPool().getConnection();
  try {
    const existing = await getPlantRow(connection, req.params.id);
    if (!existing || existing.statut_publication !== 'publie') {
      return res.status(404).json({ success: false, message: 'Plante publique introuvable' });
    }
    await connection.query(
      'INSERT IGNORE INTO plant_followers (plant_id, utilisateur_email) VALUES (?, ?)',
      [existing.id, req.user.email]
    );
    const [[count]] = await connection.query(
      'SELECT COUNT(*) AS total FROM plant_followers WHERE plant_id = ?',
      [existing.id]
    );
    return res.json({ success: true, message: 'Vous suivez cette plante.', data: { is_following: true, abonnes: Number(count.total) } });
  } catch (error) {
    console.error('Erreur suivi plante:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const unfollowPlant = async (req, res) => {
  const connection = await getPool().getConnection();
  try {
    const existing = await getPlantRow(connection, req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Plante introuvable' });
    await connection.query(
      'DELETE FROM plant_followers WHERE plant_id = ? AND utilisateur_email = ?',
      [existing.id, req.user.email]
    );
    const [[count]] = await connection.query(
      'SELECT COUNT(*) AS total FROM plant_followers WHERE plant_id = ?',
      [existing.id]
    );
    return res.json({ success: true, message: 'Vous ne suivez plus cette plante.', data: { is_following: false, abonnes: Number(count.total) } });
  } catch (error) {
    console.error('Erreur arrêt suivi plante:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const listSpecies = async (req, res) => {
  const connection = await getPool().getConnection();
  try {
    const isAdmin = ['super_admin', 'administrateur'].includes(req.user.role);
    const includeInactive = req.query.include_inactive === '1' && isAdmin;
    const [rows] = await connection.query(
      `SELECT * FROM especes_botaniques
        ${includeInactive ? '' : 'WHERE actif = 1'}
        ORDER BY nom_commun ASC`
    );
    return res.json({
      success: true,
      data: rows.map((row) =>
        isAdmin ? row : { ...row, cree_par: undefined }
      )
    });
  } catch (error) {
    console.error('Erreur catalogue botanique:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const createSpecies = async (req, res) => {
  const connection = await getPool().getConnection();
  const body = req.body || {};
  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      throw new GreenRewardsError('Droits insuffisants pour gérer le catalogue', 403);
    }
    const nomCommun = cleanText(body.nom_commun, 'Nom commun', { min: 2, max: 150, required: true });
    const [existing] = await connection.query(
      'SELECT id FROM especes_botaniques WHERE LOWER(nom_commun) = LOWER(?) LIMIT 1',
      [nomCommun]
    );
    if (existing.length > 0) throw new GreenRewardsError('Cette espèce existe déjà dans le catalogue', 409);
    const id = generateId('ESP', 3);
    await connection.query(
      `INSERT INTO especes_botaniques
         (id, nom_commun, nom_scientifique, famille_botanique, categorie, description, photo_url, actif, cree_par)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        nomCommun,
        cleanText(body.nom_scientifique, 'Nom scientifique', { max: 200 }),
        cleanText(body.famille_botanique, 'Famille botanique', { max: 150 }),
        PLANT_CATEGORIES.includes(body.categorie) ? body.categorie : 'arbre',
        cleanText(body.description, 'Description', { max: 3000 }),
        cleanUrl(body.photo_url, 'Photo'),
        body.actif === false || body.actif === 0 ? 0 : 1,
        req.user.email
      ]
    );
    const [rows] = await connection.query('SELECT * FROM especes_botaniques WHERE id = ? LIMIT 1', [id]);
    return res.status(201).json({ success: true, message: 'Espèce ajoutée au catalogue botanique', data: rows[0] });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur création espèce:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const updateSpecies = async (req, res) => {
  const connection = await getPool().getConnection();
  const body = req.body || {};
  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      throw new GreenRewardsError('Droits insuffisants pour gérer le catalogue', 403);
    }
    const [existing] = await connection.query(
      'SELECT * FROM especes_botaniques WHERE id = ? LIMIT 1',
      [req.params.id]
    );
    if (existing.length === 0) throw new GreenRewardsError('Espèce introuvable', 404);
    const current = existing[0];
    const nomCommun = cleanText(body.nom_commun ?? current.nom_commun, 'Nom commun', { min: 2, max: 150, required: true });
    const [duplicate] = await connection.query(
      'SELECT id FROM especes_botaniques WHERE LOWER(nom_commun) = LOWER(?) AND id <> ? LIMIT 1',
      [nomCommun, current.id]
    );
    if (duplicate.length > 0) throw new GreenRewardsError('Une autre espèce porte déjà ce nom', 409);
    await connection.query(
      `UPDATE especes_botaniques
          SET nom_commun = ?, nom_scientifique = ?, famille_botanique = ?, categorie = ?,
              description = ?, photo_url = ?, actif = ?
        WHERE id = ?`,
      [
        nomCommun,
        cleanText(body.nom_scientifique ?? current.nom_scientifique, 'Nom scientifique', { max: 200 }),
        cleanText(body.famille_botanique ?? current.famille_botanique, 'Famille botanique', { max: 150 }),
        PLANT_CATEGORIES.includes(body.categorie) ? body.categorie : current.categorie,
        cleanText(body.description ?? current.description, 'Description', { max: 3000 }),
        body.photo_url !== undefined ? cleanUrl(body.photo_url, 'Photo') : current.photo_url,
        body.actif === undefined ? current.actif : body.actif ? 1 : 0,
        current.id
      ]
    );
    const [rows] = await connection.query('SELECT * FROM especes_botaniques WHERE id = ? LIMIT 1', [current.id]);
    return res.json({ success: true, message: 'Espèce mise à jour', data: rows[0] });
  } catch (error) {
    if (error instanceof GreenRewardsError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Erreur mise à jour espèce:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  } finally {
    connection.release();
  }
};

const uploadPlantPhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Aucune image reçue' });
    }
    if (!isAllowedImageFile(req.file.path, req.file.mimetype)) {
      try {
        require('fs').unlinkSync(req.file.path);
      } catch (cleanupError) {
        // Le fichier a peut-être déjà été supprimé.
      }
      return res.status(400).json({
        success: false,
        message: 'Le contenu du fichier ne correspond pas à une image autorisée.'
      });
    }
    const url = uploadUrlFromFile(req.file);
    return res.status(201).json({
      success: true,
      message: 'Image téléversée',
      data: {
        url,
        hash: hashFile(req.file.path),
        filename: req.file.filename,
        size: req.file.size
      }
    });
  } catch (error) {
    console.error('Erreur téléversement image:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur lors du téléversement' });
  }
};

const escapeCsv = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const exportPlants = async (req, res) => {
  const connection = await getPool().getConnection();
  try {
    if (!['super_admin', 'administrateur'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Droits insuffisants pour exporter les données' });
    }
    const type = String(req.query.type || 'plants').toLowerCase();
    let rows = [];
    let headers = [];
    if (type === 'interventions') {
      [rows] = await connection.query(
        `SELECT ti.id, ti.arbre_id, a.code AS plant_code, a.espece AS nom_commun,
                ti.utilisateur_email, u.nom AS utilisateur_nom, ti.type_intervention,
                ti.statut, ti.date_intervention, ti.heure_intervention, ti.points_accordes,
                ti.description, ti.photo_proof_url, ti.photo_avant_url, ti.photo_apres_url,
                ti.valide_par, ti.motif_refus
           FROM tree_interventions ti
           JOIN arbres a ON a.id = ti.arbre_id
           LEFT JOIN utilisateurs u ON u.email = ti.utilisateur_email
          ORDER BY ti.created_at DESC`
      );
      headers = [
        'id', 'arbre_id', 'code_plante', 'nom_commun', 'utilisateur_email', 'utilisateur_nom',
        'type_intervention', 'statut', 'date_intervention', 'heure_intervention', 'points_accordes',
        'description', 'photo_proof_url', 'photo_avant_url', 'photo_apres_url', 'valide_par', 'motif_refus'
      ];
    } else {
      [rows] = await connection.query(
        `SELECT a.id, a.code, a.espece AS nom_commun, a.nom_scientifique, a.famille_botanique,
                a.categorie, a.statut_vie, a.statut_publication, a.quartier, a.adresse, a.coord,
                a.date_plantation, a.cree_par, a.createur_nom, a.valide_par, a.date_validation,
                a.interventions_validees, a.points_generes
           FROM (${PLANT_SELECT}) a
          ORDER BY a.created_at DESC`
      ).catch(async () => {
        const [fallback] = await connection.query(
          `SELECT a.id, a.code, a.espece AS nom_commun, a.nom_scientifique, a.famille_botanique,
                  a.categorie, a.statut_vie, a.statut_publication, a.quartier, a.adresse, a.coord,
                  a.date_plantation, a.cree_par, u.nom AS createur_nom, a.valide_par, a.date_validation,
                  (SELECT COUNT(*) FROM tree_interventions ti WHERE ti.arbre_id = a.id AND ti.statut = 'valide') AS interventions_validees,
                  (SELECT COALESCE(SUM(ti.points_accordes), 0) FROM tree_interventions ti WHERE ti.arbre_id = a.id AND ti.statut = 'valide') AS points_generes
             FROM arbres a
             LEFT JOIN utilisateurs u ON u.email = a.cree_par
            ORDER BY a.created_at DESC`
        );
        return [fallback];
      });
      if (!Array.isArray(rows)) rows = rows || [];
      headers = [
        'id', 'code', 'nom_commun', 'nom_scientifique', 'famille_botanique', 'categorie',
        'statut_vie', 'statut_publication', 'quartier', 'adresse', 'coord', 'date_plantation',
        'cree_par', 'createur_nom', 'valide_par', 'date_validation', 'interventions_validees', 'points_generes'
      ];
    }

    const lines = [headers.join(';')];
    rows.forEach((row) => {
      lines.push(headers.map((header) => escapeCsv(row[header])).join(';'));
    });
    const filename = `naatal-${type === 'interventions' ? 'interventions' : 'plantes'}-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(`\ufeff${lines.join('\r\n')}`);
  } catch (error) {
    console.error('Erreur export plantes:', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur lors de l’export' });
  } finally {
    connection.release();
  }
};

module.exports = {
  listPlants,
  getPublicPlant,
  getPlant,
  getPlantStats,
  createPlant,
  updatePlant,
  updatePlantStatus,
  regenerateQrCode,
  deletePlant,
  followPlant,
  unfollowPlant,
  listSpecies,
  createSpecies,
  updateSpecies,
  uploadPlantPhoto,
  exportPlants,
  hashUploadedUrl
};
