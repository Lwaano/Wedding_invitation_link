export function createCalendarFile({ bride, groom, ceremony, startsAt, endsAt }) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wedding Invitation//EN',
    'BEGIN:VEVENT',
    `UID:${toUtcStamp(startsAt)}@wedding-invitation`,
    `DTSTAMP:${toUtcStamp(new Date())}`,
    `DTSTART:${toUtcStamp(startsAt)}`,
    `DTEND:${toUtcStamp(endsAt)}`,
    `SUMMARY:${escapeText(`Wedding of ${groom.name} & ${bride.name}`)}`,
    `LOCATION:${escapeText(`${ceremony.venue}, ${ceremony.address}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

// 2027-09-04T09:00:00.000Z becomes 20270904T090000Z
function toUtcStamp(date) {
  return new Date(date).toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function escapeText(text) {
  return text.replace(/[\\;,]/g, '\\$&');
}
