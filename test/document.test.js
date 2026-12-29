import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate as pause } from 'node:timers/promises';
import { createDocument } from '../server/document.js';

/** Conditional writes as Netlify Blobs documents them: checking and saving is a single step. */
function createAtomicStore() {
  let entry = null;
  let version = 0;
  return {
    async getWithMetadata() {
      await pause();
      return entry && { data: JSON.parse(entry.json), etag: entry.etag };
    },
    async setJSON(key, value, { onlyIfMatch, onlyIfNew }) {
      await pause();
      const isAllowed = onlyIfNew ? !entry : entry?.etag === onlyIfMatch;
      if (!isAllowed) return { modified: false };
      version += 1;
      entry = { json: JSON.stringify(value), etag: String(version) };
      return { modified: true };
    },
  };
}

test('changes from several servers at once are all kept', async () => {
  const store = createAtomicStore();
  const servers = Array.from({ length: 5 }, () => createDocument(store, 'list', []));
  const numbers = Array.from({ length: 50 }, (unused, index) => index);

  await Promise.all(numbers.map((number) =>
    servers[number % servers.length].update((list) => { list.push(number); })));

  assert.deepEqual((await servers[0].read()).toSorted((a, b) => a - b), numbers);
});

test('a change that fails does not block the next one', async () => {
  const list = createDocument(createAtomicStore(), 'list', []);
  await assert.rejects(list.update(() => { throw new Error('broken'); }), /broken/);
  await list.update((items) => { items.push('saved'); });
  assert.deepEqual(await list.read(), ['saved']);
});
