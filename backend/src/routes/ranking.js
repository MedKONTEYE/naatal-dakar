const express = require('express');
const router = express.Router();
const {
  getRanking,
  getQuartierRanking,
  awardBadge,
  getAvailableBadges
} = require('../controllers/rankingController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', getRanking);
router.get('/quartier', getQuartierRanking);
router.post('/badge', requirePermission('operations.write'), awardBadge);
router.get('/badges-disponibles', getAvailableBadges);

module.exports = router;