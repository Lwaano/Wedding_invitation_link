import { request } from './api.js';

const FIELDS = ['title', 'fullName', 'phone', 'side', 'attending'];

const RESULT_MESSAGES = {
  pending: 'Thank you. Your reply has been received. We will message you once your place is confirmed.',
  approved: 'Thank you. Your place is confirmed. We will send your reference number on WhatsApp.',
  regrets: 'Thank you for letting us know. We will miss you on the day.',
};

export function setUpRsvpForm(form) {
  const deadline = new Date(form.closest('[data-deadline]').dataset.deadline);
  if (new Date() > deadline) {
    showResult(form, 'Replies have closed. Please contact us if you still need to reach us.');
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    showErrors(form, {});

    try {
      const { status } = await request('POST', '/api/rsvps', Object.fromEntries(new FormData(form)));
      showResult(form, RESULT_MESSAGES[status]).focus();
    } catch (error) {
      showErrors(form, error.fields, error.message);
    } finally {
      button.disabled = false;
    }
  });
}

function showErrors(form, fieldErrors, message = '') {
  form.querySelector('#form-error').textContent = message;

  for (const name of FIELDS) {
    form.querySelector(`#${name}-error`).textContent = fieldErrors[name] ?? '';
    for (const input of form.querySelectorAll(`[name="${name}"]`)) {
      input.setAttribute('aria-invalid', String(name in fieldErrors));
    }
  }
  form.querySelector('[aria-invalid="true"]')?.focus();
}

function showResult(form, message) {
  const result = document.querySelector('#rsvp-result');
  form.hidden = true;
  result.textContent = message;
  result.hidden = false;
  return result;
}
