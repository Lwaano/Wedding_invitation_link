import { createHash, randomBytes } from 'node:crypto';
import { createDocument } from './document.js';
import { hashPassword, matchesHash } from './password.js';

const MINUTE = 60 * 1000;
const FAILED_LOGIN_WINDOW = 15 * MINUTE;
const MAX_FAILED_LOGINS = 10;

export const SESSION_LENGTH = 7 * 24 * 60 * MINUTE;

/** Keeps the hosts' password, their sessions and recent failed logins. */
export function createAccessStore(store, initialPassword) {
  const access = createDocument(store, 'access', {
    chosenPassword: null, // { hash, replacedHash } once the hosts pick their own
    sessions: [],
    failedLogins: [],
  });

  // Setting a new initial password cancels the chosen one, which is the way back in if it is forgotten.
  function currentHash({ chosenPassword }) {
    const isChosenInUse = chosenPassword && matchesHash(initialPassword, chosenPassword.replacedHash);
    return isChosenInUse ? chosenPassword.hash : hashPassword(initialPassword);
  }

  return {
    async isPasswordRight(password) {
      return matchesHash(password, currentHash(await access.read()));
    },

    changePassword(password) {
      const chosenPassword = {
        hash: hashPassword(password),
        replacedHash: hashPassword(initialPassword),
      };
      return access.update((state) => { state.chosenPassword = chosenPassword; });
    },

    async hasSession(token) {
      const { sessions } = await access.read();
      return sessions.some(({ id, expiresAt }) => id === toSessionId(token) && expiresAt > Date.now());
    },

    /** Returns the token of the new session. */
    async startSession() {
      const token = randomBytes(32).toString('hex');
      const session = { id: toSessionId(token), expiresAt: Date.now() + SESSION_LENGTH };
      await access.update((state) => {
        state.sessions = [...state.sessions.filter(({ expiresAt }) => expiresAt > Date.now()), session];
      });
      return token;
    },

    endSession(token) {
      return access.update((state) => {
        state.sessions = state.sessions.filter(({ id }) => id !== toSessionId(token));
      });
    },

    endOtherSessions(token) {
      return access.update((state) => {
        state.sessions = state.sessions.filter(({ id }) => id === toSessionId(token));
      });
    },

    async isLockedOut(address) {
      const { failedLogins } = await access.read();
      const recent = failedLogins.filter((login) => login.address === address && isRecent(login));
      return recent.length >= MAX_FAILED_LOGINS;
    },

    recordFailedLogin(address) {
      return access.update((state) => {
        state.failedLogins = [...state.failedLogins.filter(isRecent), { address, at: Date.now() }];
      });
    },
  };
}

const isRecent = ({ at }) => at > Date.now() - FAILED_LOGIN_WINDOW;

// Storing a hash means the stored data alone cannot be used to sign in.
const toSessionId = (token) => createHash('sha256').update(token).digest('hex');
