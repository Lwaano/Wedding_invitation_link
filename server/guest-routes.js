import { Router } from 'express';
import { toCsv } from './csv.js';
import { GuestStatus } from './guest-store.js';

const CSV_COLUMNS = ['reference', 'title', 'fullName', 'phone', 'side', 'status', 'createdAt'];

/** Routes for the hosts. The app only reaches these after checking the session. */
export function createGuestRoutes(guests) {
  const router = Router();

  router.get('/guests', async (req, res) => {
    res.json(await guests.read());
  });

  router.get('/guests.csv', async (req, res) => {
    const { guests: rows } = await guests.read();
    res.attachment('guest-list.csv').send(toCsv(CSV_COLUMNS, rows));
  });

  router.patch('/guests/:id', async (req, res) => {
    const changes = readGuestChanges(req.body);
    if (!changes) return res.status(422).json({ error: 'Invalid change.' });

    const guest = await guests.update(req.params.id, changes);
    if (!guest) return res.status(404).json({ error: 'Guest not found.' });
    res.json(guest);
  });

  router.delete('/guests/:id', async (req, res) => {
    if (!await guests.remove(req.params.id)) {
      return res.status(404).json({ error: 'Guest not found.' });
    }
    res.json({ ok: true });
  });

  router.put('/settings/auto-approve', async (req, res) => {
    const enabled = req.body?.enabled;
    if (typeof enabled !== 'boolean') return res.status(422).json({ error: 'Invalid setting.' });
    await guests.setAutoApprove(enabled);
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
