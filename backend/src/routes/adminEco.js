const express = require('express');
const router = express.Router();
const {
  getAdminStats,
  createEcoChallenge,
  updateEcoChallenge,
  getAllEcoChallenges,
  getEcoRewards,
  updateEcoRewards
} = require('../controllers/adminEcoController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);

// Lecture du barème de récompenses : accessible à tout utilisateur connecté
router.get('/rewards', getEcoRewards);

// Route admin pour les statistiques
router.get('/admin/stats', requireAuth, requirePermission('operations.read'), getAdminStats);

// Route admin pour la gestion des défis
router.post('/challenges', requireAuth, requirePermission('operations.write'), createEcoChallenge);
router.put('/challenges/:challenge_id', requireAuth, requirePermission('operations.write'), updateEcoChallenge);
router.get('/challenges', requireAuth, requirePermission('operations.read'), getAllEcoChallenges);

// Route admin pour la configuration du barème de récompenses
router.put('/rewards', requireAuth, requirePermission('operations.write'), updateEcoRewards);

module.exports = router;