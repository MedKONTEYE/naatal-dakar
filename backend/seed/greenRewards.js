const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function seedGreenRewards(pool) {
  // Use config from db.js pattern
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'naatal_dakar',
    charset: 'utf8mb4_unicode_ci',
  };

  // Initialize the new schema
  const schemaPath = path.join(__dirname, '..', 'src', 'config', 'schema_new.sql');
  if (!fs.existsSync(schemaPath)) {
    console.error('Schema file not found:', schemaPath);
    return false;
  }
  const schema = fs.readFileSync(schemaPath, 'utf8');

  // Execute the schema using a connection with multipleStatements
  const migration = await mysql.createConnection({
    ...config,
    multipleStatements: true
  });
  try {
    await migration.query(schema);
    console.log('✅ Schema Naatal Green Rewards initialisé avec succès');
  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation du schema :', error.message);
    await migration.end();
    return false;
  }
  await migration.end();

  // Insert default rewards barème
  const [existingRewards] = await pool.query(
    'SELECT COUNT(*) AS count FROM eco_rewards'
  );
  if (existingRewards[0].count === 0) {
    await pool.query(
      'INSERT INTO eco_rewards (id, arroser_arbre, entretenir_arbre, reboisement, nettoyage_collectif, conversion_points_fcfa) VALUES (1, 10, 15, 30, 20, 1.00)'
    );
    console.log('✅ Barème de récompenses par défaut inséré');
  } else {
    console.log('ℹ️ Barème de récompenses déjà existant');
  }

  // Initialize eco_wallets for all existing users
  const [users] = await pool.query('SELECT email FROM utilisateurs');
  for (const user of users) {
    const [existingWallet] = await pool.query(
      'SELECT COUNT(*) AS count FROM eco_wallets WHERE utilisateur_email = ?',
      [user.email]
    );
    if (existingWallet[0].count === 0) {
      await pool.query(
        'INSERT INTO eco_wallets (utilisateur_email, solde_points, total_gagne, total_depense) VALUES (?, 0, 0, 0)',
        [user.email]
      );
      console.log(`✅ Portefeuille créé pour l'utilisateur ${user.email}`);
    }
  }

  console.log('✅ Seed Naatal Green Rewards terminé');
  return true;
}

module.exports = { seedGreenRewards };