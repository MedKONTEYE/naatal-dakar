const bcrypt = require('bcryptjs');
const { objectifs, interventions, plantations, arbres, equipes, campagnes } = require('../utils/demoData');
const { password: validatePassword } = require('../utils/validation');

const BCRYPT_ROUNDS = Math.min(15, Math.max(10, Number(process.env.BCRYPT_ROUNDS) || 12));

const isEmpty = async (pool, table) => {
  const [rows] = await pool.query(`SELECT COUNT(*) AS total FROM \`${table}\``);
  return Number(rows[0].total) === 0;
};

const seedDatabase = async (pool) => {
  const seed = async (table, insert) => {
    if (await isEmpty(pool, table)) {
      await insert();
      return true;
    }
    return false;
  };

  let inserted = false;

  inserted = (await seed('objectifs', () => pool.query(
    `INSERT INTO objectifs (id, arbres, survie_cible, dechets, citoyens_sensibilises, participants_actifs)
     VALUES (1, ?, ?, ?, ?, ?)`,
    [objectifs.arbres, objectifs.survieCible, objectifs.dechets, objectifs.citoyensSensibilises, objectifs.participantsActifs]
  ))) || inserted;

  inserted = (await seed('interventions', () => Promise.all(interventions.map((item) => pool.query(
    `INSERT INTO interventions
       (id, titre, description, pilier, quartier, \`date\`, responsable, statut, objectifs, realisations, coord)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.titre,
      item.description || '',
      item.pilier,
      item.quartier,
      item.date,
      item.responsable || '',
      item.statut || 'planifiee',
      JSON.stringify(item.objectifs || {}),
      JSON.stringify(item.realisations || {}),
      JSON.stringify(item.coord || null)
    ]
  ))))) || inserted;

  inserted = (await seed('plantations', () => Promise.all(plantations.map((item) => pool.query(
    `INSERT INTO plantations
       (id, site, espece, arbres_plantes, arbres_survivants, arbres_non_survivants, date_plantation, responsable, entretien)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.site,
      item.espece || '',
      item.arbresPlantes,
      item.arbresSurvivants,
      item.arbresNonSurvivants,
      item.datePlantation,
      item.responsable || '',
      item.entretien || 'a_faire'
    ]
  ))))) || inserted;

  inserted = (await seed('arbres', () => Promise.all(arbres.map((item) => pool.query(
    `INSERT INTO arbres
       (id, code, espece, nom_scientifique, categorie, site, quartier, adresse, coord, date_plantation,
        hauteur, diametre_tronc, etat, statut_vie, description, entretien, responsable,
        dernier_entretien, notes, statut_publication, date_validation)
     VALUES (?, ?, ?, ?, 'arbre', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'publie', NOW())`,
    [
      item.id,
      item.code || item.id,
      item.espece,
      item.nomScientifique || '',
      item.site || '',
      item.quartier || '',
      item.adresse || '',
      JSON.stringify(item.coord || null),
      item.datePlantation,
      item.hauteur,
      item.diametreTronc,
      item.etat || '',
      ['malade'].includes(String(item.etat || '').toLowerCase()) ? 'malade' : 'adulte',
      item.notes || '',
      item.entretien || '',
      item.responsable || '',
      item.dernierEntretien,
      item.notes || ''
    ]
  ))))) || inserted;

  inserted = (await seed('equipes', () => Promise.all(equipes.map((item) => pool.query(
    `INSERT INTO equipes
       (id, nom, description, zone, responsable, membres, activites_attribuees, statut,
        code_invitation, code_invitation_actif)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      item.id,
      item.nom,
      item.description || '',
      item.zone || '',
      item.responsable || '',
      item.membres,
      item.activitesAttribuees,
      item.statut || 'en_preparation',
      item.codeInvitation
    ]
  ))))) || inserted;

  inserted = (await seed('campagnes', () => Promise.all(campagnes.map((item) => pool.query(
    `INSERT INTO campagnes (id, nom, type, public_cible, participants, date_debut, date_fin, statut)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.nom,
      item.type || '',
      item.public || '',
      item.participants,
      item.dateDebut,
      item.dateFin,
      item.statut || 'planifiee'
    ]
  ))))) || inserted;

  inserted = (await seed('utilisateurs', async () => {
    const email = String(process.env.ADMIN_EMAIL || 'admin@naatal.dakar').trim().toLowerCase();
    const rawPassword = process.env.ADMIN_PASSWORD;
    const nom = String(process.env.ADMIN_NAME || 'Administrateur NAATAL').trim();

    if (!rawPassword) {
      throw new Error(
        'ADMIN_PASSWORD est requis pour créer le compte administrateur initial. ' +
        'Définissez un mot de passe fort dans backend/.env.'
      );
    }

    try {
      validatePassword(rawPassword, { field: 'ADMIN_PASSWORD' });
    } catch (error) {
      throw new Error(`ADMIN_PASSWORD invalide : ${error.message}`);
    }

    const motDePasse = await bcrypt.hash(rawPassword, BCRYPT_ROUNDS);

    await pool.query(
      `INSERT INTO utilisateurs (nom, email, mot_de_passe, role, actif)
       VALUES (?, ?, ?, 'super_admin', 1)`,
      [nom, email, motDePasse]
    );
    console.log(`👤 Compte administrateur créé : ${email}`);
  })) || inserted;

  // ---------------------------------------------------------------------------
  // Green Rewards : partenaires et défis de démonstration
  // ---------------------------------------------------------------------------
  inserted = (await seed('partners', () => Promise.all([
    {
      id: 'PART-001',
      nom: 'Sunu Bus',
      type: 'transport',
      adresse: 'Gare routière de Petersen, Dakar'
    },
    {
      id: 'PART-002',
      nom: 'Boutique Teranga',
      type: 'boutique',
      adresse: 'Avenue Cheikh Anta Diop, Fann'
    },
    {
      id: 'PART-003',
      nom: 'Restaurant Le Baobab',
      type: 'restaurant',
      adresse: 'Route de la Corniche Ouest, Dakar'
    },
    {
      id: 'PART-004',
      nom: 'Marché Sandaga',
      type: 'commerce',
      adresse: 'Place du Marché Sandaga, Dakar'
    },
    {
      id: 'PART-005',
      nom: 'Atelier Vélo Dakar',
      type: 'service',
      adresse: 'Rue 10, Médina, Dakar'
    }
  ].map((partner) => pool.query(
    `INSERT INTO partners (id, nom, type, adresse, actif)
     VALUES (?, ?, ?, ?, 1)`,
    [partner.id, partner.nom, partner.type, partner.adresse]
  ))))) || inserted;

  inserted = (await seed('eco_challenges', () => {
    const today = new Date();
    const dateDebut = today.toISOString().slice(0, 10);
    const dateFin = new Date(today.getTime() + 365 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const challenges = [
      {
        id: 'CHAL-001',
        titre: 'Premier geste vert',
        description: 'Réalisez votre première intervention validée pour un arbre de Dakar.',
        type: 'individuel',
        objectif: 1,
        unite: 'interventions'
      },
      {
        id: 'CHAL-002',
        titre: 'Gardien des arbres',
        description: 'Validez 5 interventions d’entretien sur les arbres de la ville.',
        type: 'individuel',
        objectif: 5,
        unite: 'interventions'
      },
      {
        id: 'CHAL-003',
        titre: 'Mobilisation citoyenne',
        description: 'Participez à l’élan collectif : 10 interventions validées sur le territoire.',
        type: 'collectif',
        objectif: 10,
        unite: 'interventions'
      }
    ];

    return Promise.all(challenges.map((challenge) => pool.query(
      `INSERT INTO eco_challenges
         (id, titre, description, type, objectif, unite, date_debut, date_fin, quartier, statut)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 'actif')`,
      [
        challenge.id,
        challenge.titre,
        challenge.description,
        challenge.type,
        challenge.objectif,
        challenge.unite,
        dateDebut,
        dateFin
      ]
    )));
  })) || inserted;

  // ---------------------------------------------------------------------------
  // Catalogue botanique interne : espèces courantes de Dakar
  // ---------------------------------------------------------------------------
  inserted = (await seed('especes_botaniques', () => {
    const species = [
      ['ESP-001', 'Baobab africain', 'Adansonia digitata', 'Malvaceae', 'arbre', 'Arbre emblématique du Sénégal, résistant à la sécheresse.'],
      ['ESP-002', 'Neem', 'Azadirachta indica', 'Meliaceae', 'arbre', 'Arbre à croissance rapide, très utilisé pour l’ombrage.'],
      ['ESP-003', 'Manguier', 'Mangifera indica', 'Anacardiaceae', 'plante_fruitiere', 'Arbre fruitier tropical apprécié pour ses mangues.'],
      ['ESP-004', 'Flamboyant', 'Delonix regia', 'Fabaceae', 'arbre', 'Arbre ornemental à fleurs rouges spectaculaires.'],
      ['ESP-005', 'Bougainvillier', 'Bougainvillea glabra', 'Nyctaginaceae', 'plante_ornementale', 'Arbuste grimpant aux bractées colorées.'],
      ['ESP-006', 'Moringa', 'Moringa oleifera', 'Moringaceae', 'plante_medicinale', 'Plante aux multiples vertus nutritionnelles et médicinales.'],
      ['ESP-007', 'Citronnier', 'Citrus limon', 'Rutaceae', 'plante_fruitiere', 'Arbuste fruitier adapté aux jardins urbains.'],
      ['ESP-008', 'Aloès vera', 'Aloe barbadensis miller', 'Asphodelaceae', 'plante_medicinale', 'Plante succulente utilisée pour ses propriétés apaisantes.'],
      ['ESP-009', 'Tamarinier', 'Tamarindus indica', 'Fabaceae', 'arbre', 'Grand arbre d’ombrage produisant des fruits comestibles.'],
      ['ESP-010', 'Hibiscus', 'Hibiscus rosa-sinensis', 'Malvaceae', 'plante_ornementale', 'Arbuste ornemental aux grandes fleurs colorées.']
    ];
    return Promise.all(species.map(([id, nomCommun, nomScientifique, famille, categorie, description]) =>
      pool.query(
        `INSERT INTO especes_botaniques
           (id, nom_commun, nom_scientifique, famille_botanique, categorie, description, actif)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [id, nomCommun, nomScientifique, famille, categorie, description]
      )
    ));
  })) || inserted;

  return inserted;
};

module.exports = { seedDatabase };
