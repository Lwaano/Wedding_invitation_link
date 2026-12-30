export const TITLES = ['Mr.', 'Mrs.', 'Ms.', 'Dr.', 'Prof.', 'Rev.', 'Hon.'];
export const SIDES = ['Bride', 'Groom'];

const MAX_NAME_LENGTH = 80;
const LOCAL_NUMBER_LENGTH = 9;
const INTERNATIONAL_NUMBER = /^\+[1-9]\d{7,14}$/;

/** Returns the cleaned reply and a message for each field that needs attention. */
export function validateRsvp(body, defaultCountryCode) {
  const input = body ?? {};
  const reply = {
    title: input.title,
    fullName: cleanText(input.fullName),
    phone: normalizePhone(input.phone, defaultCountryCode),
    side: input.side,
    attending: input.attending === 'yes',
  };

  const errors = {};
  if (!TITLES.includes(reply.title)) errors.title = 'Choose a title.';
  if (reply.fullName.length < 2) errors.fullName = 'Enter your full name.';
  if (reply.fullName.length > MAX_NAME_LENGTH) errors.fullName = 'Enter a shorter name.';
  if (!reply.phone) errors.phone = 'Enter a valid phone number, for example 0977 123 456.';
  if (!SIDES.includes(reply.side)) errors.side = 'Choose the bride’s side or the groom’s side.';
  if (!['yes', 'no'].includes(input.attending)) errors.attending = 'Please let us know if you’ll be there.';

  return { reply, errors, isValid: Object.keys(errors).length === 0 };
}

/** Converts local or international input to +<country><number>, or null when it is not a number. */
export function normalizePhone(value, defaultCountryCode) {
  const compact = cleanText(value).replace(/[\s().-]/g, '').replace(/^00/, '+');
  if (!/^\+?\d+$/.test(compact)) return null;

  let phone = compact;
  if (compact.startsWith('0')) {
    phone = `+${defaultCountryCode}${compact.slice(1)}`;
  } else if (!compact.startsWith('+')) {
    const isLocal = compact.length === LOCAL_NUMBER_LENGTH;
    phone = isLocal ? `+${defaultCountryCode}${compact}` : `+${compact}`;
  }

  // People often write the local leading zero after the country code: +260 0977...
  phone = phone.replace(`+${defaultCountryCode}0`, `+${defaultCountryCode}`);
  return INTERNATIONAL_NUMBER.test(phone) ? phone : null;
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}
