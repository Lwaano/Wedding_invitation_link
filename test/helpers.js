import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { BlobsServer } from '@netlify/blobs/server';

export const TOKEN = 'test-token';

/** Starts Netlify's own local version of Blobs with an empty folder. */
export async function startBlobs() {
  const directory = mkdtempSync(path.join(tmpdir(), 'wedding-test-'));
  const server = new BlobsServer({ directory, token: TOKEN });
  const { port } = await server.start();
  return {
    url: `http://localhost:${port}`,
    async stop() {
      await server.stop();
      rmSync(directory, { recursive: true, force: true });
    },
  };
}
