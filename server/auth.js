import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { createPasswordStore } from './password-store.js';

const COOKIE_NAME = 'host_session';
const SESSION_LENGTH = 7 * 24 * 60 * 60 * 1000;
const FIFTEEN_MINUTES = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 10;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 200;

/** One shared password for the hosts, exchanged for a session cookie. */
export function createAuth({ database, dashboardPassword, secureCookie }) {
  const passwords = createPasswordStore(database, dashboardPassword);
  const insertSession = database.prepare('INSERT INTO sessions (token, expires_at) VALUES (?, ?)');
  const findSession = database.prepare('SELECT 1 FROM sessions WHERE token = ? AND expires_at > ?');
  const removeSession = database.prepare('DELETE FROM sessions WHERE token = ? OR expires_at <= ?');

  const removeOtherSessions = database.prepare('DELETE FROM sessions WHERE token <> ?');

  const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: secureCookie, path: '/' };

  const limitAttempts = rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit: MAX_FAILED_ATTEMPTS,
    skipSuccessfulRequests: true,
    message: { error: 'Too many attempts. Please try again in 15 minutes.' },
  });

  const routes = Router();

  routes.post('/', limitAttempts, (req, res) => {
    if (!passwords.matches(req.body?.password)) {
      return res.status(401).json({ error: 'That password is not right.' });
    }
    const token = randomBytes(32).toString('hex');
    insertSession.run(token, Date.now() + SESSION_LENGTH);
    res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SESSION_LENGTH });
    res.sendStatus(204);
  });

  routes.delete('/', (req, res) => {
    removeSession.run(readToken(req), Date.now());
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.sendStatus(204);
  });

  routes.put('/password', requireHost, limitAttempts, (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    // Not 401: the session is still valid, only the typed password is wrong.
    if (!passwords.matches(currentPassword)) {
      return res.status(422).json({ error: 'Your current password is not right.' });
    }
    if (!isAcceptablePassword(newPassword)) {
      return res.status(422).json({
        error: `Choose a new password of at least ${MIN_PASSWORD_LENGTH} characters.`,
      });
    }
    passwords.change(newPassword);
    removeOtherSessions.run(readToken(req));
    res.sendStatus(204);
  });

  function requireHost(req, res, next) {
    if (findSession.get(readToken(req), Date.now())) return next();
    res.status(401).json({ error: 'Please sign in.' });
  }

  return { routes, requireHost };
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
