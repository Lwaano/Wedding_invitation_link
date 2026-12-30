import { readFileSync } from 'node:fs';
import { SIDES, TITLES } from './rsvp-validation.js';

/** Fills the HTML templates in views/ with the details from config/wedding.json. */
export function createPages(wedding) {
  const invitationTemplate = readTemplate('invitation.html');
  const dashboardTemplate = readTemplate('dashboard.html');
  const text = createText(wedding);
  const markup = createMarkup(wedding);

  return {
    invitation: (siteUrl) => fillTemplate(invitationTemplate, { ...text, siteUrl }, markup),
    dashboard: () => fillTemplate(dashboardTemplate, text, markup),
  };
}

function createText({ bride, groom, ceremony, reception, contact, ...wedding }) {
  const formatDate = (date, dateStyle) =>
    new Intl.DateTimeFormat('en-GB', { timeZone: wedding.timeZone, dateStyle })
      .formatToParts(new Date(date))
      .map(({ type, value }) => (type === 'day' ? toOrdinal(Number(value)) : value))
      .join('');

  return {
    brideName: bride.name,
    groomName: groom.name,
    brideInitial: bride.name[0],
    groomInitial: groom.name[0],
    invitation: wedding.invitation,
    startsAt: wedding.startsAt,
    rsvpDeadline: wedding.rsvpDeadline,
    weddingDate: formatDate(wedding.startsAt, 'full'),
    replyBy: formatDate(wedding.rsvpDeadline, 'long'),
    ceremonyTime: ceremony.time,
    ceremonyVenue: ceremony.venue,
    ceremonyAddress: ceremony.address,
    ceremonyMap: mapLink(ceremony),
    receptionTime: reception.time,
    receptionVenue: reception.venue,
    receptionAddress: reception.address,
    receptionMap: mapLink(reception),
    contactName: contact.name,
    contactPhone: contact.phone,
    contactLink: `tel:${contact.phone.replace(/\s/g, '')}`,
  };
}

/** 1 becomes 1st, 2 becomes 2nd, 20 becomes 20th. */
function toOrdinal(number) {
  const endings = { one: 'st', two: 'nd', few: 'rd', other: 'th' };
  return number + endings[new Intl.PluralRules('en-GB', { type: 'ordinal' }).select(number)];
}

function createMarkup({ bride, groom, programme, notes, gallery }) {
  return {
    bridePortrait: portrait(bride),
    groomPortrait: portrait(groom),
    programme: join(programme, ({ time, title }) =>
      `<li><time>${escapeHtml(time)}</time><span>${escapeHtml(title)}</span></li>`),
    notes: join(notes, ({ title, text }) =>
      `<div><dt>${escapeHtml(title)}</dt><dd>${escapeHtml(text)}</dd></div>`),
    gallery: gallerySection(gallery),
    titleOptions: join(TITLES, (title) => `<option>${title}</option>`),
    sideOptions: join(SIDES, (side) => `<option value="${side}">${side}’s side</option>`),
  };
}

function portrait({ name, photo }) {
  return photo
    ? `<img class="portrait" src="/photos/${escapeHtml(photo)}" alt="${escapeHtml(name)}">`
    : `<div class="portrait portrait--initial" aria-hidden="true">${escapeHtml(name[0])}</div>`;
}

function gallerySection(photos) {
  if (photos.length === 0) return '';
  const images = join(photos, ({ file, description }) =>
    `<img src="/photos/${escapeHtml(file)}" alt="${escapeHtml(description)}" loading="lazy" data-reveal>`);
  return `<section class="section"><h2 data-reveal>Our love, so far</h2><div class="gallery">${images}</div></section>`;
}

/** Uses the venue's own Google Maps link, then its coordinates, then a search for its name. */
function mapLink({ venue, address, coordinates, mapUrl }) {
  if (mapUrl) return mapUrl;
  const query = coordinates || `${venue}, ${address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

const join = (items, render) => items.map(render).join('\n');

function readTemplate(name) {
  return readFileSync(new URL(`../views/${name}`, import.meta.url), 'utf8');
}

/** {{name}} inserts escaped text; {{{name}}} inserts trusted markup built in this file. */
function fillTemplate(template, text, markup) {
  const lookUp = (values, key) => {
    if (values[key] === undefined) throw new Error(`Template value "${key}" is missing.`);
    return values[key];
  };
  return template.replace(/\{\{\{(\w+)\}\}\}|\{\{(\w+)\}\}/g, (match, markupKey, textKey) =>
    markupKey ? lookUp(markup, markupKey) : escapeHtml(lookUp(text, textKey)));
}

function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}
