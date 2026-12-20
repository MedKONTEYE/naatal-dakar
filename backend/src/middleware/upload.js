const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');
const PLANT_UPLOAD_DIR = path.join(UPLOAD_ROOT, 'plants');
fs.mkdirSync(PLANT_UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
]);

const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

const storage = multer.diskStorage({
  destination: (req, file, callback) => callback(null, PLANT_UPLOAD_DIR),
  filename: (req, file, callback) => {
    const extension = EXTENSIONS[file.mimetype] || path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeExtension = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(extension)
      ? extension
      : '.jpg';
    callback(null, `plant-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExtension}`);
  }
});

const uploadPlantImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return callback(new Error('Format d’image non accepté (JPEG, PNG, WEBP ou GIF uniquement).'));
    }
    return callback(null, true);
  }
});

const hashFile = (filePath) =>
  crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');

const hashUploadedUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const cleanUrl = url.trim();
  if (!cleanUrl.startsWith('/uploads/')) return null;
  const relative = cleanUrl.replace(/^\/+/, '');
  const absolute = path.resolve(UPLOAD_ROOT, '..', relative);
  if (!absolute.startsWith(path.resolve(UPLOAD_ROOT))) return null;
  if (!fs.existsSync(absolute)) return null;
  try {
    return hashFile(absolute);
  } catch (error) {
    return null;
  }
};

const uploadUrlFromFile = (file) => `/uploads/plants/${file.filename}`;

module.exports = {
  UPLOAD_ROOT,
  PLANT_UPLOAD_DIR,
  uploadPlantImage,
  hashFile,
  hashUploadedUrl,
  uploadUrlFromFile
};
