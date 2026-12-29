import { setTimeout as wait } from 'node:timers/promises';

const MAX_ATTEMPTS = 20;
const MAX_DELAY = 150;

/**
 * A JSON document in Netlify Blobs that is always read and saved as a whole.
 * Replies sent at the same moment never overwrite each other: changes made here wait their turn,
 * and a change made by another server in the meantime is noticed, so ours is applied again on top.
 */
export function createDocument(store, key, emptyValue) {
  let lastUpdate = Promise.resolve();

  async function load() {
    const entry = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' });
    return { value: entry?.data ?? structuredClone(emptyValue), etag: entry?.etag };
  }

  async function save(change) {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const { value, etag } = await load();
      const before = JSON.stringify(value);
      const result = change(value);
      if (JSON.stringify(value) === before) return result;

      const condition = etag ? { onlyIfMatch: etag } : { onlyIfNew: true };
      const { modified } = await store.setJSON(key, value, condition);
      if (modified) return result;
      await wait(Math.random() * MAX_DELAY);
    }
    throw new Error(`Could not save "${key}": too many changes at once.`);
  }

  return {
    read: async () => (await load()).value,

    /** Lets `change` edit the value, saves it and returns what `change` returned. */
    update(change) {
      const update = lastUpdate.then(() => save(change));
      lastUpdate = update.catch(() => {}); // a failed change must not block the next one
      return update;
    },
  };
}
