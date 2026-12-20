const express = require('express');
const router = express.Router();
const {
  createTreeIntervention,
  getMyTreeInterventions,
  getAllTreeInterventions,
  getTreeInterventionById,
  updateTreeInterventionStatus
} = require('../controllers/treeInterventionsController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { writeLimiter } = require('../middleware/rateLimit');

router.use(requireAuth);

// Route citoyenne pour créer une intervention et consulter les siennes
router.post('/', writeLimiter, createTreeIntervention);
router.get('/mine', getMyTreeInterventions);

// Routes d'administration pour la gestion des interventions
router.get('/', requirePermission('operations.read'), getAllTreeInterventions);
router.get('/:id', requirePermission('operations.read'), getTreeInterventionById);
router.put('/:id', requirePermission('operations.write'), writeLimiter, updateTreeInterventionStatus);

module.exports = router;