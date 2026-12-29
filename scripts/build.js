import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import wedding from '../config/wedding.json' with { type: 'json' };
import { createCalendarFile } from '../server/calendar.js';
import { createPages } from '../server/pages.js';

const PROJECT = path.join(import.meta.dirname, '..');
const OUTPUT = path.join(PROJECT, 'dist');

/** Writes the finished pages and files to dist/ and returns that folder. */
export function buildSite(siteUrl) {
  const pages = createPages(wedding);

  // Files are overwritten, not deleted first, because OneDrive can lock a folder it is syncing.
  mkdirSync(OUTPUT, { recursive: true });
  cpSync(path.join(PROJECT, 'public'), OUTPUT, { recursive: true });
  writeFileSync(path.join(OUTPUT, 'index.html'), pages.invitation(siteUrl));
  writeFileSync(path.join(OUTPUT, 'dashboard.html'), pages.dashboard());
  writeFileSync(path.join(OUTPUT, 'calendar.ics'), createCalendarFile(wedding));
  return OUTPUT;
}

if (import.meta.main) {
  // Netlify provides the site's address as URL.
  buildSite(process.env.URL ?? 'http://localhost:3000');
  console.log('Built the site in dist/');
}
