const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_DEPTH = 20;

const sanitize = (value, depth = 0) => {
  if (value === null || typeof value !== 'object') return true;
  if (depth > MAX_DEPTH) return false;
  const entries = Array.isArray(value)
    ? value.map((item, index) => [index, item])
    : Object.entries(value);
  for (const [key, child] of entries) {
    if (!Array.isArray(value) && DANGEROUS_KEYS.has(String(key))) {
      delete value[key];
      continue;
    }
    if (!sanitize(child, depth + 1)) return false;
  }
  return true;
};

// Supprime les clés de pollution de prototype et refuse les structures JSON
// excessivement imbriquées (protection contre les charges ReDoS/stack overflow).
const sanitizeRequest = (req, res, next) => {
  for (const source of ['body', 'query', 'params']) {
    if (req[source] && !sanitize(req[source])) {
      return res.status(400).json({ success: false, message: 'Requête invalide : structure trop imbriquée' });
    }
  }
  return next();
};

module.exports = sanitizeRequest;
