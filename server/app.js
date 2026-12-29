import path from 'node:path';
import express from 'express';
import { createAuth } from './auth.js';
import { createCalendarFile } from './calendar.js';
import { createGuestStore } from './guest-store.js';
import { createGuestRoutes } from './guest-routes.js';
import { createPages } from './pages.js';
import { createRsvpRoutes } from './rsvp-routes.js';

const PUBLIC_DIR = path.join(import.meta.dirname, '..', 'public');

export function createApp({ database, wedding, dashboardPassword, isProduction = false }) {
  const app = express();
  const auth = createAuth({ database, dashboardPassword, secureCookie: isProduction });
  const guests = createGuestStore(database);
  const pages = createPages(wedding);

  app.disable('x-powered-by');
  // Hosting platforms put one proxy in front of the app; trust it for the client's address.
  if (isProduction) app.set('trust proxy', 1);

  app.use(setSecurityHeaders);
  app.use(express.static(PUBLIC_DIR));
  app.use(express.json({ limit: '10kb' }));

  app.get('/', (req, res) => {
    res.send(pages.invitation(`${req.protocol}://${req.get('host')}`));
  });
  app.get('/dashboard', (req, res) => {
    res.set('X-Robots-Tag', 'noindex').send(pages.dashboard());
  });
  app.get('/calendar.ics', (req, res) => {
    res.type('text/calendar').send(createCalendarFile(wedding));
  });

  app.use('/api/rsvps', createRsvpRoutes({ guests, wedding }));
  app.use('/api/session', auth.routes);
  app.use('/api', auth.requireHost, createGuestRoutes(guests));

  app.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use(handleError);

  return app;
}

function setSecurityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
}

// Express recognises error handlers by their four parameters.
function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = error.status ?? 500;
  if (status >= 500) console.error(error);
  const message = status >= 500 ? 'Something went wrong. Please try again.' : 'Invalid request.';
  res.status(status).json({ error: message });
}
