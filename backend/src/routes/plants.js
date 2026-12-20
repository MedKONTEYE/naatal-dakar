const express = require('express');
const router = express.Router();
const {
  listPlants,
  getPublicPlant,
  getPlant,
  getPlantStats,
  createPlant,
  updatePlant,
  updatePlantStatus,
  regenerateQrCode,
  deletePlant,
  followPlant,
  unfollowPlant,
  listSpecies,
  createSpecies,
  updateSpecies,
  uploadPlantPhoto,
  exportPlants
} = require('../controllers/plantsController');
const { requireAuth, requirePermission } = require('../middleware/auth');
const { writeLimiter } = require('../middleware/rateLimit');
const { uploadPlantImage } = require('../middleware/upload');

// Fiche publique accessible en scannant le QR code, sans session.
router.get('/public/:identifier', getPublicPlant);

router.use(requireAuth);

router.get('/stats', getPlantStats);
router.get('/catalog', listSpecies);
router.post('/catalog', requirePermission('operations.write'), writeLimiter, createSpecies);
router.put('/catalog/:id', requirePermission('operations.write'), writeLimiter, updateSpecies);

router.get('/export', requirePermission('operations.write'), exportPlants);

router.post('/uploads', writeLimiter, (req, res, next) => {
  uploadPlantImage.single('file')(req, res, (error) => {
    if (error) {
      const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'Image trop volumineuse (5 Mo maximum).'
        : error.message || 'Téléversement impossible.';
      return res.status(400).json({ success: false, message });
    }
    return next();
  });
}, uploadPlantPhoto);

router.get('/', listPlants);
router.post('/', writeLimiter, createPlant);
router.get('/:id', getPlant);
router.put('/:id', writeLimiter, updatePlant);
router.patch('/:id/status', requirePermission('operations.write'), writeLimiter, updatePlantStatus);
router.post('/:id/qr/regenerate', requirePermission('operations.write'), writeLimiter, regenerateQrCode);
router.delete('/:id', requirePermission('operations.delete'), writeLimiter, deletePlant);
router.post('/:id/follow', writeLimiter, followPlant);
router.delete('/:id/follow', writeLimiter, unfollowPlant);

module.exports = router;
