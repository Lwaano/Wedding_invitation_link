import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const PASSWORD_KEY = 'dashboardPassword';
const KEY_LENGTH = 64;

/** Uses the initial password until the hosts choose their own, which is kept as a salted hash. */
export function createPasswordStore(database, initialPassword) {
  const getSetting = database.prepare('SELECT value FROM settings WHERE key = ?');
  const setSetting = database.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  const initialHash = hashPassword(initialPassword);

  return {
    matches(password) {
      if (typeof password !== 'string') return false;
      return isMatch(password, getSetting.get(PASSWORD_KEY)?.value ?? initialHash);
    },
    change: (password) => setSetting.run(PASSWORD_KEY, hashPassword(password)),
  };
}

/** Forgets the chosen password, so the initial one works again. */
export function resetPassword(database) {
  database.prepare('DELETE FROM settings WHERE key = ?').run(PASSWORD_KEY);
  database.prepare('DELETE FROM sessions').run();
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, KEY_LENGTH).toString('hex')}`;
}

function isMatch(password, storedHash) {
  const [salt, hash] = storedHash.split(':');
  return timingSafeEqual(scryptSync(password, salt, KEY_LENGTH), Buffer.from(hash, 'hex'));
}
