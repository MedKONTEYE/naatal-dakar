const express = require('express');
const router = express.Router();
const {
  getAllPartners,
  getPartnerById,
  createPartner,
  updatePartner,
  generatePartnerQRCode,
  getPartnerQRCodes
} = require('../controllers/partnersController');
const { requireAuth, requirePermission } = require('../middleware/auth');

router.use(requireAuth);

// Routes de lecture (tous utilisateurs authentifiés)
router.get('/', getAllPartners);
router.get('/:id', getPartnerById);

// Routes d'administration
router.post('/', requireAuth, requirePermission('operations.write'), createPartner);
router.put('/:id', requireAuth, requirePermission('operations.write'), updatePartner);
router.post('/:id/qr-code', requireAuth, requirePermission('operations.write'), generatePartnerQRCode);
router.get('/:id/qr-codes', requireAuth, requirePermission('operations.write'), getPartnerQRCodes);

module.exports = router;