import { request } from './api.js';
import { scatterPetalsFrom } from './petals.js';

const FIELDS = ['title', 'fullName', 'phone', 'side', 'attending'];

const RESULT_MESSAGES = {
  pending: 'Your reply has been received. We will message you once your place is confirmed.',
  approved: 'Your place is confirmed. We will send your reference number on WhatsApp.',
  regrets: 'We will miss you on the day.',
};

const ATTENDING_NOTES = {
  yes: 'Wonderful. We can’t wait to celebrate with you.',
  no: 'We’re sorry to hear that. Thank you for telling us.',
};

export function setUpRsvpForm(form) {
  const deadline = new Date(form.closest('[data-deadline]').dataset.deadline);
  if (new Date() > deadline) {
    showResult(form, 'Replies have closed. Please contact us if you still need to reach us.');
    return;
  }

  form.addEventListener('input', ({ target }) => clearError(form, target.name));
  form.addEventListener('change', ({ target }) => {
    if (target.name === 'attending') {
      form.querySelector('#attending-note').textContent = ATTENDING_NOTES[target.value];
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    showErrors(form, {});

    try {
      const reply = Object.fromEntries(new FormData(form));
      const { status } = await request('POST', '/api/rsvps', reply);
      const [firstName] = reply.fullName.trim().split(/\s+/);
      const result = showResult(form, `Thank you, ${firstName}. ${RESULT_MESSAGES[status]}`);
      result.focus();
      if (reply.attending === 'yes') scatterPetalsFrom(result);
    } catch (error) {
      showErrors(form, error.fields, error.message);
    } finally {
      button.disabled = false;
    }
  });
}

function clearError(form, name) {
  form.querySelector(`#${name}-error`).textContent = '';
  for (const input of form.querySelectorAll(`[name="${name}"]`)) input.removeAttribute('aria-invalid');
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
