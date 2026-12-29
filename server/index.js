import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createApp } from './app.js';
import { openDatabase } from './database.js';

const { DASHBOARD_PASSWORD, PORT = 3000, DATA_DIR = 'data', NODE_ENV } = process.env;

if (!DASHBOARD_PASSWORD) {
  console.error('DASHBOARD_PASSWORD is not set. Copy .env.example to .env and choose one.');
  process.exit(1);
}

mkdirSync(DATA_DIR, { recursive: true });

const app = createApp({
  database: openDatabase(path.join(DATA_DIR, 'wedding.db')),
  wedding: JSON.parse(readFileSync(new URL('../config/wedding.json', import.meta.url), 'utf8')),
  dashboardPassword: DASHBOARD_PASSWORD,
  isProduction: NODE_ENV === 'production',
});

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`Invitation: http://localhost:${PORT}`);
  console.log(`Dashboard:  http://localhost:${PORT}/dashboard`);
});
