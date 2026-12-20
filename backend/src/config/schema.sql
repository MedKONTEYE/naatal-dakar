CREATE TABLE IF NOT EXISTS objectifs (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY DEFAULT 1,
  arbres INT UNSIGNED NOT NULL DEFAULT 0,
  survie_cible INT UNSIGNED NOT NULL DEFAULT 0,
  dechets DECIMAL(10, 2) NOT NULL DEFAULT 0,
  citoyens_sensibilises INT UNSIGNED NOT NULL DEFAULT 0,
  participants_actifs INT UNSIGNED NOT NULL DEFAULT 0,
  modifie_par VARCHAR(150) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS interventions (
  id VARCHAR(20) NOT NULL PRIMARY KEY,
  titre VARCHAR(255) NOT NULL,
  description TEXT NULL,
  pilier VARCHAR(50) NOT NULL,
  quartier VARCHAR(150) NOT NULL,
  `date` DATE NOT NULL,
  responsable VARCHAR(150) NULL,
  statut VARCHAR(50) NOT NULL DEFAULT 'planifiee',
  objectifs JSON NULL,
  realisations JSON NULL,
  coord JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_interventions_pilier (pilier),
  INDEX idx_interventions_statut (statut),
  INDEX idx_interventions_date (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plantations (
  id VARCHAR(20) NOT NULL PRIMARY KEY,
  site VARCHAR(255) NOT NULL,
  espece VARCHAR(255) NULL,
  arbres_plantes INT UNSIGNED NOT NULL DEFAULT 0,
  arbres_survivants INT UNSIGNED NOT NULL DEFAULT 0,
  arbres_non_survivants INT UNSIGNED NOT NULL DEFAULT 0,
  date_plantation DATE NULL,
  responsable VARCHAR(150) NULL,
  entretien VARCHAR(50) NOT NULL DEFAULT 'a_faire',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Catalogue botanique interne : les citoyens sélectionnent une espèce existante
-- ou en proposent une nouvelle lors de l'enregistrement d'une plante.
CREATE TABLE IF NOT EXISTS especes_botaniques (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  nom_commun VARCHAR(150) NOT NULL,
  nom_scientifique VARCHAR(200) NULL,
  famille_botanique VARCHAR(150) NULL,
  categorie VARCHAR(50) NOT NULL DEFAULT 'arbre',
  description TEXT NULL,
  photo_url VARCHAR(500) NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  cree_par VARCHAR(190) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_especes_nom_commun (nom_commun),
  INDEX idx_especes_categorie (categorie),
  INDEX idx_especes_actif (actif)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Compteurs transactionnels pour les identifiants permanents NTD-ARB-000001 / NTD-PLT-000001.
CREATE TABLE IF NOT EXISTS plant_sequences (
  prefix VARCHAR(10) NOT NULL PRIMARY KEY,
  last_value INT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO plant_sequences (prefix, last_value) VALUES ('ARB', 0), ('PLT', 0);

CREATE TABLE IF NOT EXISTS arbres (
  id VARCHAR(20) NOT NULL PRIMARY KEY,
  code VARCHAR(255) NOT NULL,
  espece_id VARCHAR(50) NULL,
  espece VARCHAR(150) NOT NULL,
  nom_scientifique VARCHAR(200) NULL,
  famille_botanique VARCHAR(150) NULL,
  categorie VARCHAR(50) NOT NULL DEFAULT 'arbre',
  site VARCHAR(255) NULL,
  quartier VARCHAR(150) NULL,
  adresse VARCHAR(255) NULL,
  coord JSON NULL,
  date_plantation DATE NULL,
  hauteur DECIMAL(6, 2) NULL,
  diametre_tronc INT UNSIGNED NULL,
  etat VARCHAR(50) NULL,
  statut_vie VARCHAR(30) NOT NULL DEFAULT 'jeune_pousse',
  description TEXT NULL,
  photo_url VARCHAR(500) NULL,
  entretien VARCHAR(50) NULL,
  responsable VARCHAR(150) NULL,
  dernier_entretien DATE NULL,
  notes TEXT NULL,
  statut_publication VARCHAR(30) NOT NULL DEFAULT 'en_attente',
  cree_par VARCHAR(190) NULL,
  valide_par VARCHAR(190) NULL,
  date_validation DATETIME NULL,
  motif_refus VARCHAR(255) NULL,
  qr_code_url VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_arbres_code (code),
  INDEX idx_arbres_quartier (quartier),
  INDEX idx_arbres_statut_publication (statut_publication),
  INDEX idx_arbres_cree_par (cree_par),
  INDEX idx_arbres_categorie (categorie),
  INDEX idx_arbres_espece (espece_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- QR Code individuel et permanent de chaque plante.
-- Un QR code n'est jamais réattribué : la désactivation conserve la ligne.
CREATE TABLE IF NOT EXISTS plant_qrcodes (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  plant_id VARCHAR(20) NOT NULL,
  identifiant VARCHAR(50) NOT NULL,
  qr_url VARCHAR(500) NOT NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  desactive_le DATETIME NULL,
  cree_par VARCHAR(190) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_plant_qrcodes_identifiant (identifiant),
  INDEX idx_plant_qrcodes_plant (plant_id),
  INDEX idx_plant_qrcodes_actif (plant_id, actif),
  CONSTRAINT fk_plant_qrcodes_plant FOREIGN KEY (plant_id) REFERENCES arbres(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Photos successives de la plante (photo initiale, suivi, avant/après).
CREATE TABLE IF NOT EXISTS plant_photos (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  plant_id VARCHAR(20) NOT NULL,
  url VARCHAR(500) NOT NULL,
  legende VARCHAR(255) NULL,
  type VARCHAR(30) NOT NULL DEFAULT 'suivi',
  uploaded_by VARCHAR(190) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_plant_photos_plant (plant_id),
  CONSTRAINT fk_plant_photos_plant FOREIGN KEY (plant_id) REFERENCES arbres(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Historique des changements de statut d'une plante.
CREATE TABLE IF NOT EXISTS plant_status_history (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  plant_id VARCHAR(20) NOT NULL,
  ancien_statut VARCHAR(50) NULL,
  nouveau_statut VARCHAR(50) NOT NULL,
  motif VARCHAR(255) NULL,
  modifie_par VARCHAR(190) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_plant_status_history_plant (plant_id),
  CONSTRAINT fk_plant_status_history_plant FOREIGN KEY (plant_id) REFERENCES arbres(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS equipes (
  id VARCHAR(20) NOT NULL PRIMARY KEY,
  nom VARCHAR(200) NOT NULL,
  description TEXT NULL,
  zone VARCHAR(150) NULL,
  responsable VARCHAR(150) NULL,
  membres INT UNSIGNED NOT NULL DEFAULT 0,
  activites_attribuees INT UNSIGNED NOT NULL DEFAULT 0,
  statut VARCHAR(50) NOT NULL DEFAULT 'en_preparation',
  code_invitation VARCHAR(20) NOT NULL,
  code_invitation_actif TINYINT(1) NOT NULL DEFAULT 1,
  code_invitation_expire_le DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_equipes_code_invitation (code_invitation)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Paramètres institutionnels du programme NAATAL DAKAR.
-- Ligne unique (id = 1) : l'administrateur peut tout modifier.
CREATE TABLE IF NOT EXISTS parametres_programme (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY DEFAULT 1,
  nom VARCHAR(150) NOT NULL DEFAULT 'NAATAL DAKAR',
  sigle VARCHAR(30) NOT NULL DEFAULT 'DPDD',
  coordination VARCHAR(255) NOT NULL DEFAULT '',
  initiative VARCHAR(150) NOT NULL DEFAULT '',
  description TEXT NULL,
  modifie_par VARCHAR(150) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Paramètres institutionnels de la campagne NAATAL DAKAR.
-- Ligne unique (id = 1) : c'est l'administrateur qui fixe le début et la fin.
CREATE TABLE IF NOT EXISTS parametres_campagne (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY DEFAULT 1,
  nom VARCHAR(255) NOT NULL DEFAULT 'NAATAL DAKAR',
  date_debut DATE NOT NULL,
  date_fin DATE NOT NULL,
  modifie_par VARCHAR(150) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS campagnes (
  id VARCHAR(20) NOT NULL PRIMARY KEY,
  nom VARCHAR(255) NOT NULL,
  type VARCHAR(100) NULL,
  public_cible VARCHAR(255) NULL,
  participants INT UNSIGNED NOT NULL DEFAULT 0,
  date_debut DATE NULL,
  date_fin DATE NULL,
  statut VARCHAR(50) NOT NULL DEFAULT 'planifiee',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Un compte unique par personne : l'adresse email est la clé primaire.
-- Elle sert également d'identifiant de session et de référence aux adhésions.
CREATE TABLE IF NOT EXISTS utilisateurs (
  email VARCHAR(190) NOT NULL PRIMARY KEY,
  nom VARCHAR(150) NOT NULL,
  telephone VARCHAR(30) NULL,
  mot_de_passe VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'agent',
  permissions JSON NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  token_version INT UNSIGNED NOT NULL DEFAULT 0,
  derniere_connexion DATETIME NULL,
  derniere_activite DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_utilisateurs_role (role),
  INDEX idx_utilisateurs_actif (actif)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Suivi citoyen d'une plante publique.
CREATE TABLE IF NOT EXISTS plant_followers (
  plant_id VARCHAR(20) NOT NULL,
  utilisateur_email VARCHAR(190) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (plant_id, utilisateur_email),
  INDEX idx_plant_followers_utilisateur (utilisateur_email),
  CONSTRAINT fk_plant_followers_plant FOREIGN KEY (plant_id) REFERENCES arbres(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_plant_followers_utilisateur FOREIGN KEY (utilisateur_email) REFERENCES utilisateurs(email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Adhésions des comptes utilisateurs aux équipes.
-- L'email référence directement la clé primaire de `utilisateurs` et suit
-- automatiquement les changements d'adresse. La contrainte d'unicité empêche
-- un utilisateur de rejoindre deux fois la même équipe.
CREATE TABLE IF NOT EXISTS membres_equipes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  equipe_id VARCHAR(20) NOT NULL,
  utilisateur_email VARCHAR(190) NOT NULL,
  role_membre VARCHAR(50) NOT NULL DEFAULT 'membre',
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_membres_equipes (equipe_id, utilisateur_email),
  INDEX idx_membres_equipes_utilisateur (utilisateur_email),
  CONSTRAINT fk_membres_equipes_equipe FOREIGN KEY (equipe_id) REFERENCES equipes(id) ON DELETE CASCADE,
  CONSTRAINT fk_membres_equipes_utilisateur FOREIGN KEY (utilisateur_email) REFERENCES utilisateurs(email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Messagerie privée entre utilisateurs
-- ---------------------------------------------------------------------------
-- Une conversation privée réunit exactement deux comptes. `pair_key` est une
-- empreinte SHA-256 des deux emails triés : elle garantit qu'une même paire
-- d'utilisateurs ne peut pas avoir deux conversations, même en cas de clics
-- simultanés. Les participants sont aussi stockés dans
-- `conversation_participants` pour les accusés de lecture et l'évolution future
-- vers des conversations de groupe.
CREATE TABLE IF NOT EXISTS conversations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  pair_key CHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_conversations_pair (pair_key),
  INDEX idx_conversations_updated (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversation_participants (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  conversation_id BIGINT UNSIGNED NOT NULL,
  user_email VARCHAR(190) NOT NULL,
  last_read_at DATETIME NULL,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_conversation_participants (conversation_id, user_email),
  INDEX idx_conversation_participants_user (user_email),
  CONSTRAINT fk_conversation_participants_conversation
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  CONSTRAINT fk_conversation_participants_user
    FOREIGN KEY (user_email) REFERENCES utilisateurs(email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Les messages sont toujours persistés dans MySQL avant d'être diffusés par
-- Socket.IO. La suppression est logique (`is_deleted`) afin de conserver
-- l'historique et de notifier l'interlocuteur sans casser la pagination.
CREATE TABLE IF NOT EXISTS messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  conversation_id BIGINT UNSIGNED NOT NULL,
  sender_id VARCHAR(190) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_messages_conversation (conversation_id, id),
  INDEX idx_messages_sender (sender_id),
  CONSTRAINT fk_messages_conversation
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  CONSTRAINT fk_messages_sender
    FOREIGN KEY (sender_id) REFERENCES utilisateurs(email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Module Naatal Green Rewards : Arbres et interventions citoyennes
-- ---------------------------------------------------------------------------

-- Table des interventions citoyennes pour l'entretien des arbres
CREATE TABLE IF NOT EXISTS tree_interventions (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  utilisateur_email VARCHAR(190) NOT NULL,
  arbre_id VARCHAR(20) NOT NULL,
  type_intervention VARCHAR(50) NOT NULL,
  points_accordes INT UNSIGNED NOT NULL DEFAULT 0,
  date_intervention DATE NOT NULL,
  heure_intervention TIME NOT NULL,
  coord_gps JSON NULL,
  photo_proof_url VARCHAR(500) NULL,
  photo_avant_url VARCHAR(500) NULL,
  photo_apres_url VARCHAR(500) NULL,
  photo_hash CHAR(64) NULL,
  description TEXT NULL,
  source VARCHAR(20) NOT NULL DEFAULT 'qr',
  distance_metres DECIMAL(10, 2) NULL,
  verification_notes VARCHAR(255) NULL,
  statut VARCHAR(50) NOT NULL DEFAULT 'en_attente',
  date_validation DATE NULL,
  valide_par VARCHAR(190) NULL,
  motif_refus VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tree_interventions_utilisateur (utilisateur_email),
  INDEX idx_tree_interventions_arbre (arbre_id),
  INDEX idx_tree_interventions_statut (statut),
  INDEX idx_tree_interventions_date (date_intervention),
  INDEX idx_tree_interventions_photo_hash (photo_hash),
  CONSTRAINT fk_tree_interventions_utilisateur FOREIGN KEY (utilisateur_email) REFERENCES utilisateurs(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tree_interventions_arbre FOREIGN KEY (arbre_id) REFERENCES arbres(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Portefeuille écologique de chaque utilisateur
CREATE TABLE IF NOT EXISTS eco_wallets (
  utilisateur_email VARCHAR(190) NOT NULL PRIMARY KEY,
  solde_points INT UNSIGNED NOT NULL DEFAULT 0,
  total_gagne INT UNSIGNED NOT NULL DEFAULT 0,
  total_depense INT UNSIGNED NOT NULL DEFAULT 0,
  dernier_credits DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_eco_wallets_utilisateur (utilisateur_email),
  CONSTRAINT fk_eco_wallets_utilisateur FOREIGN KEY (utilisateur_email) REFERENCES utilisateurs(email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Historique complet des transactions de points
CREATE TABLE IF NOT EXISTS eco_transactions (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  utilisateur_email VARCHAR(190) NOT NULL,
  type ENUM('credit', 'debit') NOT NULL,
  montant INT UNSIGNED NOT NULL,
  raison VARCHAR(255) NOT NULL,
  reference_id VARCHAR(50) NULL,
  date_transaction TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_eco_transactions_utilisateur (utilisateur_email),
  INDEX idx_eco_transactions_date (date_transaction),
  CONSTRAINT fk_eco_transactions_utilisateur FOREIGN KEY (utilisateur_email) REFERENCES utilisateurs(email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Barème des récompenses (configurable par admin)
CREATE TABLE IF NOT EXISTS eco_rewards (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY DEFAULT 1,
  arroser_arbre INT UNSIGNED NOT NULL DEFAULT 10,
  entretenir_arbre INT UNSIGNED NOT NULL DEFAULT 15,
  reboisement INT UNSIGNED NOT NULL DEFAULT 30,
  nettoyage_collectif INT UNSIGNED NOT NULL DEFAULT 20,
  plantation_arbre INT UNSIGNED NOT NULL DEFAULT 40,
  compost_sol INT UNSIGNED NOT NULL DEFAULT 20,
  protection_arbre INT UNSIGNED NOT NULL DEFAULT 15,
  signalement_alerte INT UNSIGNED NOT NULL DEFAULT 5,
  autre_action INT UNSIGNED NOT NULL DEFAULT 10,
  conversion_points_fcfa DECIMAL(10, 2) NOT NULL DEFAULT 1.00,
  plafond_points_transaction INT UNSIGNED NOT NULL DEFAULT 0,
  pourcentage_max_reduction DECIMAL(5, 2) NOT NULL DEFAULT 100.00,
  modifie_par VARCHAR(150) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Partenaires (transporteurs, boutiques, commerces)
CREATE TABLE IF NOT EXISTS partners (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  nom VARCHAR(255) NOT NULL,
  type ENUM('transport', 'boutique', 'restaurant', 'commerce', 'service') NOT NULL,
  adresse VARCHAR(500) NULL,
  coord_gps JSON NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  solde_redemption DECIMAL(15, 2) NOT NULL DEFAULT 0,
  modifie_par VARCHAR(150) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- QR codes des partenaires
CREATE TABLE IF NOT EXISTS partner_qrcodes (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  partner_id VARCHAR(50) NOT NULL,
  qr_code_url VARCHAR(500) NOT NULL,
  qr_code_identifiant VARCHAR(100) NOT NULL,
  expire_le DATETIME NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_partner_qrcodes_identifiant (qr_code_identifiant),
  INDEX idx_partner_qrcodes_partner (partner_id),
  CONSTRAINT fk_partner_qrcodes_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Badges citoyens
CREATE TABLE IF NOT EXISTS citizen_badges (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  utilisateur_email VARCHAR(190) NOT NULL,
  badge_id VARCHAR(50) NOT NULL,
  badge_nom VARCHAR(100) NOT NULL,
  badge_description TEXT NULL,
  obtenue_le TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_citizen_badges_user_badge (utilisateur_email, badge_id),
  INDEX idx_citizen_badges_utilisateur (utilisateur_email),
  CONSTRAINT fk_citizen_badges_utilisateur FOREIGN KEY (utilisateur_email) REFERENCES utilisateurs(email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Défis écologiques
CREATE TABLE IF NOT EXISTS eco_challenges (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  titre VARCHAR(255) NOT NULL,
  description TEXT NULL,
  type ENUM('individuel', 'collectif') NOT NULL DEFAULT 'collectif',
  objectif INT UNSIGNED NOT NULL,
  unite VARCHAR(50) NOT NULL DEFAULT 'points',
  date_debut DATE NOT NULL,
  date_fin DATE NULL,
  quartier VARCHAR(150) NULL,
  statut ENUM('actif', 'termine', 'annule') NOT NULL DEFAULT 'actif',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Historique des paiements par QR code
CREATE TABLE IF NOT EXISTS payments (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  utilisateur_email VARCHAR(190) NOT NULL,
  partner_id VARCHAR(50) NOT NULL,
  type ENUM('reduction', 'paiement') NOT NULL DEFAULT 'reduction',
  montant_fcfa DECIMAL(15, 2) NOT NULL,
  montant_achat DECIMAL(15, 2) NULL,
  reduction_fcfa DECIMAL(15, 2) NULL,
  reste_a_payer DECIMAL(15, 2) NULL,
  taux_conversion DECIMAL(10, 2) NULL,
  solde_apres INT UNSIGNED NULL,
  reference_paiement VARCHAR(100) NULL,
  payment_request_id VARCHAR(50) NULL,
  points_deboursees INT UNSIGNED NOT NULL,
  qr_code_scan VARCHAR(50) NULL,
  statut ENUM('en_attente', 'valide', 'refuse', 'annule') NOT NULL DEFAULT 'en_attente',
  date_transaction TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  date_regulation DATE NULL,
  mot_de_passe_transaction VARCHAR(255) NULL,
  UNIQUE KEY uk_payments_reference (reference_paiement),
  INDEX idx_payments_utilisateur (utilisateur_email),
  INDEX idx_payments_partner (partner_id),
  INDEX idx_payments_qr (qr_code_scan),
  INDEX idx_payments_statut (statut),
  CONSTRAINT fk_payments_utilisateur FOREIGN KEY (utilisateur_email) REFERENCES utilisateurs(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_payments_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Demandes de paiement marchand : le commerçant génère un QR signé contenant
-- le montant de l'achat et une référence unique, à usage unique.
CREATE TABLE IF NOT EXISTS payment_requests (
  id VARCHAR(50) NOT NULL PRIMARY KEY,
  partner_id VARCHAR(50) NOT NULL,
  montant_fcfa DECIMAL(15, 2) NOT NULL,
  reference VARCHAR(100) NOT NULL,
  statut ENUM('en_attente', 'utilise', 'expire', 'annule') NOT NULL DEFAULT 'en_attente',
  expire_le DATETIME NULL,
  cree_par VARCHAR(190) NULL,
  utilise_par VARCHAR(190) NULL,
  payment_id VARCHAR(50) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_payment_requests_reference (reference),
  INDEX idx_payment_requests_partner (partner_id),
  INDEX idx_payment_requests_statut (statut),
  INDEX idx_payment_requests_expire (expire_le),
  CONSTRAINT fk_payment_requests_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
