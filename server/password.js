import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 64;

/** Passwords are only ever stored as salted hashes. */
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${deriveKey(password, salt).toString('hex')}`;
}

export function matchesHash(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  return typeof password === 'string'
    && timingSafeEqual(deriveKey(password, salt), Buffer.from(key, 'hex'));
}

const deriveKey = (password, salt) => scryptSync(password, salt, KEY_LENGTH);
