import { Router } from 'express';
import { validateRsvp } from './rsvp-validation.js';

export function createRsvpRoutes({ guests, wedding }) {
  const router = Router();

  router.post('/', async (req, res) => {
    if (new Date() > new Date(wedding.rsvpDeadline)) {
      return res.status(403).json({ error: 'Replies have closed.' });
    }

    const { reply, errors, isValid } = validateRsvp(req.body, wedding.defaultCountryCode);
    if (!isValid) {
      return res.status(422).json({ error: 'Please check the highlighted fields.', fields: errors });
    }

    const guest = await guests.add(reply);
    if (!guest) {
      return res.status(409).json({
        error: `We already have your reply, thank you. If your plans have changed, please contact ${wedding.contact.name}.`,
      });
    }
    res.status(201).json({ status: guest.status });
  });

  return router;
}
