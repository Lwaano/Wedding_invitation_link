import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import wedding from '../config/wedding.json' with { type: 'json' };
import { startBlobs, TOKEN } from './helpers.js';

const PASSWORD = 'test-password';
let blobs;
let handleRequest;

before(async () => {
  blobs = await startBlobs();
  // The same variables Netlify sets for a deployed function.
  const connection = { edgeURL: blobs.url, uncachedEdgeURL: blobs.url, token: TOKEN, siteID: 'test' };
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify(connection)).toString('base64');
  process.env.DASHBOARD_PASSWORD = PASSWORD;
  ({ default: handleRequest } = await import('../netlify/functions/api.js'));
});
after(() => blobs.stop());

function send(method, path, { body, cookie = '' } = {}) {
  const request = new Request(`https://example.com${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body && JSON.stringify(body),
  });
  return handleRequest(request, { ip: '127.0.0.1', params: {} });
}

test('the Netlify function takes a reply and shows it to a signed-in host', {
  skip: new Date() > new Date(wedding.rsvpDeadline) && 'replies have closed',
}, async () => {
  const reply = { title: 'Mrs.', fullName: 'Chileshe Bandá', phone: '0966 111 222', side: 'Bride', attending: 'yes' };
  assert.equal((await send('POST', '/api/rsvps', { body: reply })).status, 201);
  assert.equal((await send('GET', '/api/guests')).status, 401);

  const signIn = await send('POST', '/api/session', { body: { password: PASSWORD } });
  assert.equal(signIn.status, 200);
  const setCookie = signIn.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly; Secure; SameSite=Strict/);

  const response = await send('GET', '/api/guests', { cookie: setCookie.split(';')[0] });
  const { guests } = await response.json();
  assert.equal(guests[0].fullName, 'Chileshe Bandá');
});
