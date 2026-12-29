import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, beforeEach, test } from 'node:test';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/database.js';

const PASSWORD = 'test-password';
const wedding = {
  ...JSON.parse(readFileSync(new URL('../config/wedding.json', import.meta.url), 'utf8')),
  rsvpDeadline: '2999-01-01T00:00:00Z',
};
const reply = { title: 'Mr.', fullName: 'Mwila Musonda', phone: '0977 123 456', side: 'Groom', attending: 'yes' };

let server;
let cookie;

function start(overrides = {}) {
  const app = createApp({
    database: openDatabase(':memory:'),
    wedding: { ...wedding, ...overrides },
    dashboardPassword: PASSWORD,
  });
  return new Promise((resolve) => {
    const listening = app.listen(0, () => resolve(listening));
  });
}

function send(method, path, body) {
  return fetch(`http://localhost:${server.address().port}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body && JSON.stringify(body),
  });
}

async function signIn() {
  const response = await send('POST', '/api/session', { password: PASSWORD });
  cookie = response.headers.get('set-cookie').split(';')[0];
}

const listGuests = async () => (await (await send('GET', '/api/guests')).json()).guests;

beforeEach(async () => {
  server?.close();
  cookie = '';
  server = await start();
});
after(() => server.close());

test('the invitation page is filled in and has absolute preview links', async () => {
  const html = await (await send('GET', '/')).text();
  assert.ok(html.includes(`<span>${wedding.bride.name}</span>`));
  assert.match(html, /og:image" content="http:\/\/localhost:\d+\/images\/share\.png/);
  assert.doesNotMatch(html, /\{\{/);
});

test('guest details are private without signing in', async () => {
  for (const [method, path] of [['GET', '/api/guests'], ['GET', '/api/guests.csv'], ['PATCH', '/api/guests/1'], ['DELETE', '/api/guests/1'], ['PUT', '/api/settings/auto-approve']]) {
    assert.equal((await send(method, path)).status, 401, `${method} ${path}`);
  }
  assert.equal((await send('POST', '/api/session', { password: 'wrong' })).status, 401);
});

test('a reply is pending until a host approves it', async () => {
  const response = await send('POST', '/api/rsvps', reply);
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { status: 'pending' });

  await signIn();
  const [guest] = await listGuests();
  assert.equal(guest.phone, '+260977123456');
  assert.equal(guest.reference, 'W101');

  await send('PATCH', `/api/guests/${guest.id}`, { status: 'approved' });
  assert.equal((await listGuests())[0].status, 'approved');

  assert.equal((await send('DELETE', `/api/guests/${guest.id}`)).status, 204);
  assert.equal((await listGuests()).length, 0);
});

test('auto-approve confirms attending guests only', async () => {
  await signIn();
  await send('PUT', '/api/settings/auto-approve', { enabled: true });
  await send('POST', '/api/rsvps', reply);
  await send('POST', '/api/rsvps', { ...reply, fullName: 'Grace Tembo', attending: 'no' });
  assert.deepEqual((await listGuests()).map((guest) => guest.status), ['regrets', 'approved']);
});

test('the same guest cannot reply twice', async () => {
  await send('POST', '/api/rsvps', reply);
  const again = await send('POST', '/api/rsvps', { ...reply, fullName: 'mwila  musonda', phone: '+260 977 123 456' });
  assert.equal(again.status, 409);
});

test('invalid replies name the fields to fix', async () => {
  const response = await send('POST', '/api/rsvps', {});
  assert.equal(response.status, 422);
  assert.deepEqual(Object.keys((await response.json()).fields), ['title', 'fullName', 'phone', 'side', 'attending']);
});

test('replies are refused after the deadline', async () => {
  server.close();
  server = await start({ rsvpDeadline: '2020-01-01T00:00:00Z' });
  assert.equal((await send('POST', '/api/rsvps', reply)).status, 403);
});

test('signing out ends the session on the server', async () => {
  await signIn();
  await send('DELETE', '/api/session');
  assert.equal((await send('GET', '/api/guests')).status, 401);
});

test('changing the password replaces the old one and signs out other devices', async () => {
  const newPassword = 'a-better-password';
  const change = (body) => send('PUT', '/api/session/password', body);

  assert.equal((await change({ currentPassword: PASSWORD, newPassword })).status, 401);

  await signIn();
  const otherDevice = cookie;
  await signIn();
  assert.equal((await change({ currentPassword: 'wrong', newPassword })).status, 422);
  assert.equal((await change({ currentPassword: PASSWORD, newPassword: 'short' })).status, 422);
  assert.equal((await change({ currentPassword: PASSWORD, newPassword })).status, 204);
  assert.equal((await send('GET', '/api/guests')).status, 200);

  cookie = otherDevice;
  assert.equal((await send('GET', '/api/guests')).status, 401);
  assert.equal((await send('POST', '/api/session', { password: PASSWORD })).status, 401);
  assert.equal((await send('POST', '/api/session', { password: newPassword })).status, 204);
});
