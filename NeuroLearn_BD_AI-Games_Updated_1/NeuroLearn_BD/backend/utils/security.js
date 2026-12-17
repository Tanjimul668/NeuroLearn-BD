import crypto from 'crypto';

const TOKEN_SECRET = process.env.TOKEN_SECRET || 'neurolearn-bd-secret';

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 64, 'sha512').toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, expectedHash) {
  if (!password || !salt || !expectedHash) {
    return false;
  }

  const normalizedSalt = typeof salt === 'string' ? salt : salt.salt || '';
  const normalizedExpectedHash = typeof expectedHash === 'string' ? expectedHash : expectedHash.hash || '';

  if (!normalizedSalt || !normalizedExpectedHash) {
    return false;
  }

  const { hash } = hashPassword(password, normalizedSalt);

  try {
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(normalizedExpectedHash, 'hex'));
  } catch {
    return false;
  }
}

export function createToken(payload) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', TOKEN_SECRET).update(encodedPayload).digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function createAuthToken(user) {
  return createToken({
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    issuedAt: Date.now()
  });
}

export function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const [payload, signature] = token.split('.');
  if (!payload || !signature) {
    return null;
  }

  const expectedSignature = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}