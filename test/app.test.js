import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { getStore } from '@netlify/blobs';
import config from '../config/wedding.json' with { type: 'json' };
import { createApp } from '../server/app.js';
import { startBlobs, TOKEN } from './helpers.js';

const PASSWORD = 'test-password';
const wedding = { ...config, rsvpDeadline: '2999-01-01T00:00:00Z' };
const reply = { title: 'Mr.', fullName: 'Mwila Musonda', phone: '0977 123 456', side: 'Groom', attending: 'yes' };

let blobs;
let server;
let cookie;

function start({ dashboardPassword = PASSWORD, ...overrides } = {}) {
  const app = createApp({
    store: getStore({
      name: 'wedding', siteID: 'test', token: TOKEN, edgeURL: blobs.url, uncachedEdgeURL: blobs.url,
    }),
    wedding: { ...wedding, ...overrides },
    dashboardPassword,
    secureCookie: false,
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

async function signIn(password = PASSWORD) {
  const response = await send('POST', '/api/session', { password });
  cookie = response.headers.get('set-cookie').split(';')[0];
}

const listGuests = async () => (await (await send('GET', '/api/guests')).json()).guests;

beforeEach(async () => {
  cookie = '';
  blobs = await startBlobs();
  server = await start();
});
afterEach(async () => {
  server.close();
  await blobs.stop();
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
  assert.match(guest.reference, /^[A-Z0-9]{4}$/);

  await send('PATCH', `/api/guests/${guest.id}`, { status: 'approved' });
  assert.equal((await listGuests())[0].status, 'approved');

  assert.equal((await send('DELETE', `/api/guests/${guest.id}`)).status, 200);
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
  assert.equal((await change({ currentPassword: PASSWORD, newPassword })).status, 200);
  assert.equal((await send('GET', '/api/guests')).status, 200);

  cookie = otherDevice;
  assert.equal((await send('GET', '/api/guests')).status, 401);
  assert.equal((await send('POST', '/api/session', { password: PASSWORD })).status, 401);
  assert.equal((await send('POST', '/api/session', { password: newPassword })).status, 200);
});

test('replies sent at the same moment are all kept', async () => {
  const names = Array.from({ length: 20 }, (unused, index) => `Guest Number ${index}`);
  const responses = await Promise.all(names.map((fullName) => send('POST', '/api/rsvps', { ...reply, fullName })));
  assert.deepEqual([...new Set(responses.map(({ status }) => status))], [201]);

  await signIn();
  const guests = await listGuests();
  assert.deepEqual(guests.map(({ fullName }) => fullName).toSorted(), names.toSorted());
  assert.equal(new Set(guests.map(({ reference }) => reference)).size, names.length);
});

test('repeated wrong passwords lock that visitor out', async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    assert.equal((await send('POST', '/api/session', { password: 'wrong' })).status, 401);
  }
  assert.equal((await send('POST', '/api/session', { password: PASSWORD })).status, 429);
});

test('a forgotten password is replaced by setting a new initial one', async () => {
  await signIn();
  await send('PUT', '/api/session/password', { currentPassword: PASSWORD, newPassword: 'forgotten-password' });

  server.close();
  server = await start({ dashboardPassword: 'new-initial-password' });
  assert.equal((await send('POST', '/api/session', { password: 'forgotten-password' })).status, 401);
  assert.equal((await send('POST', '/api/session', { password: 'new-initial-password' })).status, 200);
});

test('changing an unknown guest reports that it was not found', async () => {
  await signIn();
  assert.equal((await send('PATCH', '/api/guests/nobody', { status: 'approved' })).status, 404);
  assert.equal((await send('DELETE', '/api/guests/nobody')).status, 404);
});
