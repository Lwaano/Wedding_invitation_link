import { request } from './api.js';
import { countByStatus, createGuestRow, filterGuests } from './guest-list.js';
import { invitationMessage, whatsAppLink } from './messages.js';
import { setUpPasswordDialog } from './password-dialog.js';

const REFRESH_INTERVAL = 30_000;
const TOAST_DURATION = 3_000;
const UNAUTHORIZED = 401;

const find = (selector) => document.querySelector(selector);

const loginView = find('#login');
const dashboardView = find('#dashboard');
const guestList = find('#guests');
const autoApprove = find('#auto-approve');
const filters = { search: find('#search'), status: find('#status-filter'), side: find('#side-filter') };

let guests = [];
let toastTimer;

/* ---------- Views ---------- */

function showDashboard(isSignedIn) {
  loginView.hidden = isSignedIn;
  dashboardView.hidden = !isSignedIn;
}

function showToast(message) {
  find('#toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { find('#toast').textContent = ''; }, TOAST_DURATION);
}

function render() {
  const visible = filterGuests(guests, {
    search: filters.search.value,
    status: filters.status.value,
    side: filters.side.value,
  });
  guestList.replaceChildren(...visible.map(createGuestRow));

  for (const total of document.querySelectorAll('[data-total]')) {
    total.textContent = countByStatus(guests, total.dataset.total);
  }

  find('#empty').hidden = visible.length > 0;
  find('#empty').textContent = guests.length === 0
    ? 'No replies yet. Share your invitation and they will appear here.'
    : 'No guests match this search.';
}

/* ---------- Data ---------- */

async function loadGuests() {
  const data = await request('GET', '/api/guests');
  autoApprove.checked = data.autoApprove;
  showDashboard(true);

  // Redrawing only on change keeps keyboard focus in place during background refreshes.
  if (guestList.children.length === 0 || JSON.stringify(data.guests) !== JSON.stringify(guests)) {
    guests = data.guests;
    render();
  }
}

/** Runs a task and reports failure in one place. An expired session returns to the sign-in form. */
async function attempt(task) {
  find('#dashboard-error').textContent = '';
  try {
    await task();
  } catch (error) {
    if (error.status === UNAUTHORIZED) showDashboard(false);
    else find('#dashboard-error').textContent = error.message;
  }
}

async function updateGuest(id, changes) {
  await request('PATCH', `/api/guests/${id}`, changes);
  await loadGuests();
}

const guestActions = {
  approve: ({ id }) => updateGuest(id, { status: 'approved' }),
  decline: ({ id }) => updateGuest(id, { status: 'declined' }),
  notify: ({ id }) => updateGuest(id, { notified: true }),
  async remove({ id, fullName }) {
    if (!window.confirm(`Delete the reply from ${fullName}? This cannot be undone.`)) return;
    await request('DELETE', `/api/guests/${id}`);
    await loadGuests();
  },
};

/* ---------- Events ---------- */

find('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  find('#login-error').textContent = '';
  try {
    await request('POST', '/api/session', { password: form.password.value });
    form.reset();
    await loadGuests();
  } catch (error) {
    find('#login-error').textContent = error.message;
  }
});

find('#sign-out').addEventListener('click', () => attempt(async () => {
  await request('DELETE', '/api/session');
  guests = [];
  render();
  showDashboard(false);
}));

setUpPasswordDialog({
  dialog: find('#password-dialog'),
  openButton: find('#change-password'),
  onChanged: () => showToast('Password changed'),
});

guestList.addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  const id = Number(event.target.closest('.guest').dataset.id);
  attempt(() => guestActions[action](guests.find((guest) => guest.id === id)));
});

for (const control of Object.values(filters)) control.addEventListener('input', render);

autoApprove.addEventListener('change', () => attempt(async () => {
  const enabled = autoApprove.checked;
  try {
    await request('PUT', '/api/settings/auto-approve', { enabled });
    showToast(enabled ? 'New replies will be approved automatically' : 'You will approve each reply');
  } catch (error) {
    autoApprove.checked = !enabled;
    throw error;
  }
}));

find('#copy-message').addEventListener('click', () => attempt(async () => {
  await navigator.clipboard.writeText(invitationMessage(invitationLink));
  showToast('Message copied');
}));

/* ---------- Start ---------- */

const invitationLink = `${window.location.origin}/`;
find('#share-link').textContent = invitationLink;
find('#share-whatsapp').href = whatsAppLink(invitationMessage(invitationLink));

showDashboard(false);
attempt(loadGuests);
setInterval(() => {
  if (!dashboardView.hidden && !document.hidden) attempt(loadGuests);
}, REFRESH_INTERVAL);
