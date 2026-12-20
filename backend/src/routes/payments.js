const express = require('express');
const router = express.Router();
const {
  initiatePayment,
  validatePayment,
  getMyPayments,
  scanCitizenQRCode,
  confirmQrPayment,
  createPaymentRequest,
  listPaymentRequests
} = require('../controllers/paymentsController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);

// Routes citoyen
router.get('/mine', getMyPayments);
router.post('/initiate', initiatePayment);
router.post('/scan', scanCitizenQRCode);
router.post('/preview', scanCitizenQRCode);
router.post('/confirm', confirmQrPayment);

// Génération et suivi des QR codes de paiement marchand (admin / agent autorisé)
router.post('/requests', requirePermission('operations.write'), createPaymentRequest);
router.get('/requests', requirePermission('operations.read'), listPaymentRequests);

// Validation manuelle d'un paiement en attente (admin)
router.post('/:payment_id/validate', requirePermission('operations.write'), validatePayment);

module.exports = router;
