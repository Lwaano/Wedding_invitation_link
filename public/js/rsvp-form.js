import { request } from './api.js';
import { scatterPetalsFrom } from './petals.js';

const FIELDS = ['title', 'fullName', 'phone', 'side', 'attending'];

const RESULT_MESSAGES = {
  pending: 'Your reply has reached us, and our hearts are full. We’ll send you a message once your place is confirmed.',
  approved: 'Your place is saved, and our hearts are full. We’ll send your reference number on WhatsApp.',
  regrets: 'We’ll miss you dearly, and you’ll be in our hearts that day.',
};

const ATTENDING_NOTES = {
  yes: 'You’ve made our hearts so happy. We can’t wait to celebrate with you.',
  no: 'We’ll miss you dearly. Thank you for letting us know.',
};

export function setUpRsvpForm(form) {
  const deadline = new Date(form.closest('[data-deadline]').dataset.deadline);
  if (new Date() > deadline) {
    showResult(form, 'Our guest list is now complete. If you still need to reach us, please call the number below.');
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
