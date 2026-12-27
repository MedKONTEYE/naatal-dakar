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