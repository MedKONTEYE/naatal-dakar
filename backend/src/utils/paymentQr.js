const crypto = require('crypto');
const { getJwtSecret } = require('../config/security');
const { GreenRewardsError, roundFcfa } = require('./greenRewards');

const PAYMENT_QR_PREFIX = 'NAATAL-PAY:';

// Clé dédiée aux QR de paiement. À défaut de PAYMENT_QR_SECRET, une clé
// dérivée du secret JWT est utilisée pour ne rien casser en production.
const getPaymentQrKey = () => {
  const secret = String(process.env.PAYMENT_QR_SECRET || '').trim() || getJwtSecret();
  return crypto.createHash('sha256').update(`naatal-dakar-payment-qr-v1:${secret}`).digest();
};

const signEncodedPayload = (encoded) =>
  crypto.createHmac('sha256', getPaymentQrKey()).update(encoded).digest('base64url');

const isPaymentQrPayload = (value) =>
  typeof value === 'string' && value.trim().startsWith(PAYMENT_QR_PREFIX);

/**
 * Construit le contenu signé du QR code marchand.
 * Le QR embarque le commerçant, le montant et la référence ; la signature
 * HMAC-SHA256 empêche toute falsification avant validation serveur.
 */
const buildPaymentQrPayload = ({ id, partner_id, montant_fcfa, reference }) => {
  const payload = {
    v: 1,
    id: String(id),
    partner_id: String(partner_id),
    montant_fcfa: roundFcfa(montant_fcfa),
    reference: String(reference)
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signEncodedPayload(encoded);
  return `${PAYMENT_QR_PREFIX}${encoded}.${signature}`;
};

/**
 * Vérifie la signature et extrait les informations du QR code marchand.
 * La validité en base (statut, expiration, partenaire) reste contrôlée
 * séparément par le contrôleur de paiement.
 */
const parsePaymentQrPayload = (rawValue) => {
  const raw = typeof rawValue === 'string' ? rawValue.trim() : '';
  if (!raw.startsWith(PAYMENT_QR_PREFIX)) {
    throw new GreenRewardsError('QR code de paiement invalide', 400);
  }

  const token = raw.slice(PAYMENT_QR_PREFIX.length);
  const separator = token.lastIndexOf('.');
  if (separator <= 0 || separator === token.length - 1) {
    throw new GreenRewardsError('QR code de paiement invalide', 400);
  }

  const encoded = token.slice(0, separator);
  const providedSignature = token.slice(separator + 1);
  const expectedSignature = signEncodedPayload(encoded);

  const providedBuffer = Buffer.from(providedSignature, 'utf8');
  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
  if (
    providedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    throw new GreenRewardsError('QR code de paiement invalide ou altéré', 400);
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch (error) {
    throw new GreenRewardsError('QR code de paiement invalide', 400);
  }

  const montant = Number(payload?.montant_fcfa);
  if (
    payload?.v !== 1 ||
    typeof payload.id !== 'string' ||
    !payload.id.trim() ||
    typeof payload.partner_id !== 'string' ||
    !payload.partner_id.trim() ||
    typeof payload.reference !== 'string' ||
    !payload.reference.trim() ||
    !Number.isFinite(montant) ||
    montant <= 0
  ) {
    throw new GreenRewardsError('QR code de paiement invalide', 400);
  }

  return {
    id: payload.id.trim(),
    partner_id: payload.partner_id.trim(),
    montant_fcfa: roundFcfa(montant),
    reference: payload.reference.trim()
  };
};

module.exports = {
  PAYMENT_QR_PREFIX,
  isPaymentQrPayload,
  buildPaymentQrPayload,
  parsePaymentQrPayload
};
