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

// Vérifie la signature binaire réelle du fichier : le Content-Type déclaré par
// le navigateur ne suffit pas (un fichier HTML peut être annoncé comme image).
const isAllowedImageFile = (filePath, mimeType) => {
  try {
    const buffer = Buffer.alloc(12);
    const descriptor = fs.openSync(filePath, 'r');
    fs.readSync(descriptor, buffer, 0, 12, 0);
    fs.closeSync(descriptor);
    if (mimeType === 'image/jpeg') {
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mimeType === 'image/png') {
      return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    }
    if (mimeType === 'image/gif') {
      return buffer.subarray(0, 3).toString('ascii') === 'GIF';
    }
    if (mimeType === 'image/webp') {
      return (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    return false;
  } catch (error) {
    return false;
  }
};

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
  uploadUrlFromFile,
  isAllowedImageFile
};
