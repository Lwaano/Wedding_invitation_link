/** Hides the page behind an envelope until the guest opens it. */
export function setUpCover() {
  const cover = document.querySelector('#cover');
  const invitation = document.querySelector('#invitation');

  // A link such as /#rsvp should go straight to that section.
  if (window.location.hash) {
    cover.remove();
    return;
  }

  invitation.inert = true;
  document.body.style.overflow = 'hidden';

  document.querySelector('#open-invitation').addEventListener('click', () => {
    invitation.inert = false;
    document.body.style.overflow = '';
    cover.classList.add('cover--open');
  }, { once: true });
}
