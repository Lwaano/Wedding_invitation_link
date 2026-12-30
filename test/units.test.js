import assert from 'node:assert/strict';
import { test } from 'node:test';
import wedding from '../config/wedding.json' with { type: 'json' };
import { toCsv } from '../server/csv.js';
import { createPages } from '../server/pages.js';
import { normalizePhone } from '../server/rsvp-validation.js';

test('phone numbers are stored in one international format', () => {
  for (const input of ['0977 123 456', '977123456', '260977123456', '+260 977-123-456', '00260977123456', '+260 0977 123 456']) {
    assert.equal(normalizePhone(input, '260'), '+260977123456', input);
  }
  assert.equal(normalizePhone('+44 7700 900123', '260'), '+447700900123');
  for (const input of ['', 'hello', '12', undefined, {}]) {
    assert.equal(normalizePhone(input, '260'), null);
  }
});

test('CSV cells are quoted and cannot run as formulas', () => {
  assert.equal(toCsv(['name'], [{ name: '=1+1' }, { name: 'A "B", C' }]), '"name"\r\n"\'=1+1"\r\n"A ""B"", C"');
});

test('photos appear once they are listed, and text is escaped', () => {
  const html = createPages({
    ...wedding,
    bride: { name: 'Ann <3', photo: 'bride.jpg' },
    gallery: [{ file: 'one.jpg', description: 'At the lake' }],
  }).invitation('https://example.com');

  assert.match(html, /src="\/photos\/bride\.jpg" alt="Ann &lt;3"/);
  assert.match(html, /src="\/photos\/one\.jpg" alt="At the lake"/);
  assert.doesNotMatch(html, /Ann <3/);
});

test('a venue’s own map link is used when given', () => {
  const ceremony = { ...wedding.ceremony, mapUrl: 'https://maps.app.goo.gl/example' };
  assert.ok(createPages({ ...wedding, ceremony }).invitation('https://example.com').includes('href="https://maps.app.goo.gl/example"'));
});

test('map links use coordinates when given and the venue name otherwise', () => {
  const html = createPages({
    ...wedding,
    ceremony: { time: '11:00', venue: 'Chapel', address: 'Mazabuka', coordinates: '-15.8,27.7' },
    reception: { time: '14:00', venue: 'Hall', address: 'Mazabuka' },
  }).invitation('https://example.com');

  assert.ok(html.includes('query=-15.8%2C27.7"'));
  assert.ok(html.includes('query=Hall%2C%20Mazabuka"'));
});

test('the invitation is filled in and has absolute preview links', () => {
  const html = createPages(wedding).invitation('https://example.com');
  assert.ok(html.includes(`<b>${wedding.bride.name}</b>`));
  assert.ok(html.includes('og:image" content="https://example.com/images/share.png"'));
  assert.doesNotMatch(html, /\{\{/);
});

test('dates are written the way people say them', () => {
  const datesOf = (day) => createPages({ ...wedding, startsAt: `2027-03-${day}T11:00:00+02:00` }).dashboard();
  assert.ok(datesOf('20').includes('Saturday, 20th March 2027') || datesOf('20').includes('Saturday 20th March 2027'));
  for (const [day, written] of [['01', '1st'], ['02', '2nd'], ['03', '3rd'], ['12', '12th'], ['21', '21st']]) {
    assert.ok(datesOf(day).includes(` ${written} March 2027`), written);
  }
});
