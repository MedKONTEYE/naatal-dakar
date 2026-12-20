const express = require('express');
const router = express.Router();
const {
  getCitizenBadges,
  getAvailableChallenges,
  checkBadgeEligibility
} = require('../controllers/citizenBadgesController');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', getCitizenBadges);
router.get('/challenges/available', getAvailableChallenges);
router.get('/challenges/:badge_id/eligibility', checkBadgeEligibility);

module.exports = router;