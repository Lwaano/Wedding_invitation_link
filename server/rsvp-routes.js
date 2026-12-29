import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { validateRsvp } from './rsvp-validation.js';

const TEN_MINUTES = 10 * 60 * 1000;
// Generous, because guests on one mobile network can share an address.
const MAX_REPLIES_PER_WINDOW = 60;

export function createRsvpRoutes({ guests, wedding }) {
  const router = Router();

  const limitReplies = rateLimit({
    windowMs: TEN_MINUTES,
    limit: MAX_REPLIES_PER_WINDOW,
    message: { error: 'Too many replies just now. Please try again in a few minutes.' },
  });

  router.post('/', limitReplies, (req, res) => {
    if (new Date() > new Date(wedding.rsvpDeadline)) {
      return res.status(403).json({ error: 'Replies have closed.' });
    }

    const { reply, errors, isValid } = validateRsvp(req.body, wedding.defaultCountryCode);
    if (!isValid) {
      return res.status(422).json({ error: 'Please check the highlighted fields.', fields: errors });
    }

    if (guests.hasReplied(reply)) {
      return res.status(409).json({
        error: `We already have your reply. To change it, please contact ${wedding.contact.name}.`,
      });
    }

    const { status } = guests.add(reply);
    res.status(201).json({ status });
  });

  return router;
}
