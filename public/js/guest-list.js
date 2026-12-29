import { confirmationMessage, whatsAppLink } from './messages.js';

const STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  declined: 'Declined',
  regrets: 'Can’t attend',
};

const template = document.querySelector('#guest-template');

export function filterGuests(guests, { search, status, side }) {
  const words = search.trim().toLowerCase();
  // Lets "0977 123" find a number stored as +260977123456.
  const digits = words.replace(/[\s+]/g, '').replace(/^0+/, '');
  const isNumber = /^\d+$/.test(digits);

  return guests.filter((guest) => {
    const matchesSearch = `${guest.title} ${guest.fullName} ${guest.reference}`.toLowerCase().includes(words)
      || (isNumber && guest.phone.includes(digits));
    return matchesSearch
      && (!status || guest.status === status)
      && (!side || guest.side === side);
  });
}

export function countByStatus(guests, status) {
  return guests.filter((guest) => guest.status === status).length;
}

export function createGuestRow(guest) {
  const row = template.content.cloneNode(true).firstElementChild;
  const field = (name) => row.querySelector(`[data-field="${name}"]`);
  const action = (name) => row.querySelector(`[data-action="${name}"]`);
  const isApproved = guest.status === 'approved';

  row.dataset.id = guest.id;
  row.classList.add(`guest--${guest.status}`);
  field('name').textContent = `${guest.title} ${guest.fullName}`;
  field('details').textContent = `${guest.reference}, ${guest.side}’s side, ${guest.phone}`;
  field('status').textContent = STATUS_LABELS[guest.status];
  field('status').classList.add(`status--${guest.status}`);

  action('approve').hidden = isApproved;
  action('decline').hidden = !['pending', 'approved'].includes(guest.status);
  action('notify').hidden = !isApproved;
  action('notify').textContent = guest.notified ? 'Send again' : 'Send confirmation';
  action('notify').href = whatsAppLink(confirmationMessage(guest), guest.phone);

  return row;
}
