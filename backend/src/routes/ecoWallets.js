const express = require('express');
const router = express.Router();
const {
  getEcoWallet,
  getEcoTransactionHistory,
  convertPointsToRedemption
} = require('../controllers/ecoWalletsController');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', getEcoWallet);
router.get('/transactions', getEcoTransactionHistory);
router.post('/convert', convertPointsToRedemption);

module.exports = router;