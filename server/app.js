import express from 'express';
import { createAuth } from './auth.js';
import { createGuestRoutes } from './guest-routes.js';
import { createGuestStore } from './guest-store.js';
import { createRsvpRoutes } from './rsvp-routes.js';

/** The API behind the reply form and the dashboard. The pages themselves are static files. */
export function createApp({ store, wedding, dashboardPassword, secureCookie }) {
  if (!dashboardPassword) throw new Error('DASHBOARD_PASSWORD is not set.');

  const app = express();
  const auth = createAuth({ store, dashboardPassword, secureCookie });
  const guests = createGuestStore(store);

  app.disable('x-powered-by');
  app.use('/api', disableCaching, express.json({ limit: '10kb' }));
  app.use('/api/rsvps', createRsvpRoutes({ guests, wedding }));
  app.use('/api/session', auth.routes);
  app.use('/api', auth.requireHost, createGuestRoutes(guests));
  app.use('/api', handleError);

  return app;
}

function disableCaching(req, res, next) {
  res.set('Cache-Control', 'no-store');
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
