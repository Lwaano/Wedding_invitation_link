import { request } from './api.js';

/** Opens the change-password form and calls onChanged once the new password is saved. */
export function setUpPasswordDialog({ dialog, openButton, onChanged }) {
  const form = dialog.querySelector('form');
  const saveButton = form.querySelector('[type="submit"]');
  const errorMessage = dialog.querySelector('.form-error');

  openButton.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    form.reset();
    errorMessage.textContent = '';
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const { currentPassword, newPassword, repeatPassword } = Object.fromEntries(new FormData(form));

    if (newPassword !== repeatPassword) {
      errorMessage.textContent = 'The new passwords do not match.';
      return;
    }

    errorMessage.textContent = '';
    saveButton.disabled = true;
    try {
      await request('PUT', '/api/session/password', { currentPassword, newPassword });
      dialog.close();
      onChanged();
    } catch (error) {
      errorMessage.textContent = error.message;
    } finally {
      saveButton.disabled = false;
    }
  });
}
