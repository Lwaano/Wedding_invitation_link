import { Router } from 'express';
import { createAccessStore, SESSION_LENGTH } from './access-store.js';

const COOKIE_NAME = 'host_session';
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 200;

/** One shared password for the hosts, exchanged for a session cookie. */
export function createAuth({ store, dashboardPassword, secureCookie }) {
  const access = createAccessStore(store, dashboardPassword);
  const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: secureCookie, path: '/' };
  const routes = Router();

  async function requireHost(req, res, next) {
    const token = readToken(req);
    if (token && await access.hasSession(token)) return next();
    res.status(401).json({ error: 'Please sign in.' });
  }

  async function limitAttempts(req, res, next) {
    if (!await access.isLockedOut(clientAddress(req))) return next();
    res.status(429).json({ error: 'Too many attempts. Please try again in 15 minutes.' });
  }

  async function isPasswordRight(req, password) {
    if (await access.isPasswordRight(password)) return true;
    await access.recordFailedLogin(clientAddress(req));
    return false;
  }

  routes.post('/', limitAttempts, async (req, res) => {
    if (!await isPasswordRight(req, req.body?.password)) {
      return res.status(401).json({ error: 'That password is not right.' });
    }
    const token = await access.startSession();
    res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SESSION_LENGTH });
    res.json({ ok: true });
  });

  routes.delete('/', async (req, res) => {
    await access.endSession(readToken(req));
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.json({ ok: true });
  });

  routes.put('/password', requireHost, limitAttempts, async (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    // Not 401: the session is still valid, only the typed password is wrong.
    if (!await isPasswordRight(req, currentPassword)) {
      return res.status(422).json({ error: 'Your current password is not right.' });
    }
    if (!isAcceptablePassword(newPassword)) {
      return res.status(422).json({
        error: `Choose a new password of at least ${MIN_PASSWORD_LENGTH} characters.`,
      });
    }
    await access.changePassword(newPassword);
    await access.endOtherSessions(readToken(req));
    res.json({ ok: true });
  });

  return { routes, requireHost };
}

// Netlify reports the visitor's address in this header; it is absent when running locally.
function clientAddress(req) {
  return req.get('x-nf-client-connection-ip') ?? req.socket.remoteAddress ?? 'unknown';
}

function readToken(req) {
  const cookies = (req.headers.cookie ?? '').split('; ');
  const cookie = cookies.find((entry) => entry.startsWith(`${COOKIE_NAME}=`));
  return cookie ? cookie.slice(COOKIE_NAME.length + 1) : '';
}

function isAcceptablePassword(password) {
  return typeof password === 'string'
    && password.length >= MIN_PASSWORD_LENGTH
    && password.length <= MAX_PASSWORD_LENGTH;
}
