// Runs the whole site on this computer. On Netlify, netlify/functions/api.js takes this file's place.
import { mkdirSync } from 'node:fs';
import { getStore } from '@netlify/blobs';
import { BlobsServer } from '@netlify/blobs/server';
import express from 'express';
import wedding from '../config/wedding.json' with { type: 'json' };
import { buildSite } from '../scripts/build.js';
import { createApp } from './app.js';

const { DASHBOARD_PASSWORD, PORT = 3000, DATA_DIR = 'data' } = process.env;

if (!DASHBOARD_PASSWORD) {
  console.error('DASHBOARD_PASSWORD is not set. Copy .env.example to .env and choose one.');
  process.exit(1);
}

const siteFolder = buildSite(`http://localhost:${PORT}`);

express()
  .use(express.static(siteFolder, { extensions: ['html'] }))
  .use(createApp({
    store: await openLocalStore(),
    wedding,
    dashboardPassword: DASHBOARD_PASSWORD,
    secureCookie: false,
  }))
  .listen(PORT, (error) => {
    if (error) throw error;
    console.log(`Invitation: http://localhost:${PORT}`);
    console.log(`Dashboard:  http://localhost:${PORT}/dashboard`);
  });

async function openLocalStore() {
  mkdirSync(DATA_DIR, { recursive: true });
  const token = 'local';
  const { port } = await new BlobsServer({ directory: DATA_DIR, token }).start();
  const edgeURL = `http://localhost:${port}`;
  return getStore({ name: 'wedding', siteID: 'local', token, edgeURL, uncachedEdgeURL: edgeURL });
}
