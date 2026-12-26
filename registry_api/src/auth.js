const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('./config');

// kind: 'admin' | 'client' — keeps the two token spaces separate even
// when user ids coincide across the two tables.
function issueToken(kind, userId) {
  return jwt.sign({ kind, userId }, config.tokenSecret, { algorithm: 'HS256' });
}

// Returns { kind, userId } when the token is valid, otherwise null.
function verifyToken(token) {
  if (typeof token !== 'string') return null;
  let payload;
  try {
    payload = jwt.verify(token, config.tokenSecret, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  if (payload.kind !== 'admin' && payload.kind !== 'client') return null;
  const userId = payload.userId;
  if (!Number.isInteger(userId) || userId <= 0) return null;
  return { kind: payload.kind, userId };
}

// Random 6-digit numeric SMS code (stored in the sms_code column and
// verified by POST /check_sms_code before being removed from the record).
function randomSmsCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

// SMS codes are derived from the user id so they can be verified without
// an extra table (the schema stores sms_code only as a status flag).
// In production, codes should be generated randomly, stored per session
// and sent through an SMS provider.
function deriveSmsCode(userId) {
  return crypto
    .createHmac('sha256', config.tokenSecret)
    .update(`sms:${userId}`)
    .digest('hex')
    .slice(0, 6);
}

module.exports = { issueToken, verifyToken, deriveSmsCode, randomSmsCode };
