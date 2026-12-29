import { Router } from 'express';
import { toCsv } from './csv.js';
import { GuestStatus } from './guest-store.js';

const CSV_COLUMNS = ['reference', 'title', 'fullName', 'phone', 'side', 'status', 'createdAt'];

/** Routes for the hosts. The app only reaches these after checking the session. */
export function createGuestRoutes(guests) {
  const router = Router();

  router.get('/guests', (req, res) => {
    res.json({ guests: guests.list(), autoApprove: guests.isAutoApproveOn() });
  });

  router.get('/guests.csv', (req, res) => {
    res.attachment('guest-list.csv').send(toCsv(CSV_COLUMNS, guests.list()));
  });

  router.patch('/guests/:id', (req, res) => {
    const changes = readGuestChanges(req.body);
    if (!changes) return res.status(422).json({ error: 'Invalid change.' });

    const guest = guests.update(Number(req.params.id), changes);
    if (!guest) return res.status(404).json({ error: 'Guest not found.' });
    res.json(guest);
  });

  router.delete('/guests/:id', (req, res) => {
    if (!guests.remove(Number(req.params.id))) {
      return res.status(404).json({ error: 'Guest not found.' });
    }
    res.sendStatus(204);
  });

  router.put('/settings/auto-approve', (req, res) => {
    const enabled = req.body?.enabled;
    if (typeof enabled !== 'boolean') return res.status(422).json({ error: 'Invalid setting.' });
    guests.setAutoApprove(enabled);
    res.json({ autoApprove: enabled });
  });

  return router;
}

function readGuestChanges(body) {
  const { status, notified } = body ?? {};
  const changes = {};

  if (status !== undefined) {
    if (!Object.values(GuestStatus).includes(status)) return null;
    changes.status = status;
  }
  if (notified !== undefined) {
    if (typeof notified !== 'boolean') return null;
    changes.notified = notified;
  }
  return Object.keys(changes).length > 0 ? changes : null;
}
