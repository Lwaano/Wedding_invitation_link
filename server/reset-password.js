import path from 'node:path';
import { openDatabase } from './database.js';
import { resetPassword } from './password-store.js';

const { DATA_DIR = 'data' } = process.env;

resetPassword(openDatabase(path.join(DATA_DIR, 'wedding.db')));
console.log('Done. Sign in with the DASHBOARD_PASSWORD from your .env file.');
