export const GuestStatus = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  DECLINED: 'declined', // the hosts turned the request down
  REGRETS: 'regrets', // the guest cannot attend
});

const REFERENCE_OFFSET = 100;
const AUTO_APPROVE = 'autoApprove';

/** All reading and writing of guests and guest-list settings. */
export function createGuestStore(database) {
  const statements = {
    all: database.prepare('SELECT * FROM guests ORDER BY id DESC'),
    find: database.prepare('SELECT * FROM guests WHERE id = ?'),
    findReply: database.prepare('SELECT id FROM guests WHERE phone = ? AND full_name = ?'),
    insert: database.prepare(
      `INSERT INTO guests (title, full_name, phone, side, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ),
    update: database.prepare('UPDATE guests SET status = ?, notified = ? WHERE id = ?'),
    remove: database.prepare('DELETE FROM guests WHERE id = ?'),
    getSetting: database.prepare('SELECT value FROM settings WHERE key = ?'),
    setSetting: database.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)'),
  };

  const isAutoApproveOn = () => statements.getSetting.get(AUTO_APPROVE)?.value === 'true';

  function find(id) {
    const row = statements.find.get(id);
    return row && toGuest(row);
  }

  function initialStatus(attending) {
    if (!attending) return GuestStatus.REGRETS;
    return isAutoApproveOn() ? GuestStatus.APPROVED : GuestStatus.PENDING;
  }

  return {
    find,
    isAutoApproveOn,

    list: () => statements.all.all().map(toGuest),

    hasReplied: ({ phone, fullName }) => Boolean(statements.findReply.get(phone, fullName)),

    add({ title, fullName, phone, side, attending }) {
      const { lastInsertRowid } = statements.insert.run(
        title, fullName, phone, side, initialStatus(attending), new Date().toISOString(),
      );
      return find(lastInsertRowid);
    },

    update(id, changes) {
      const guest = find(id);
      if (!guest) return undefined;
      const { status, notified } = { ...guest, ...changes };
      statements.update.run(status, Number(notified), id);
      return find(id);
    },

    remove: (id) => statements.remove.run(id).changes > 0,

    setAutoApprove: (enabled) => statements.setSetting.run(AUTO_APPROVE, String(enabled)),
  };
}

function toGuest(row) {
  return {
    id: row.id,
    reference: `W${REFERENCE_OFFSET + row.id}`,
    title: row.title,
    fullName: row.full_name,
    phone: row.phone,
    side: row.side,
    status: row.status,
    notified: Boolean(row.notified),
    createdAt: row.created_at,
  };
}
