import { startCountdown } from './countdown.js';
import { setUpCover } from './cover.js';
import { setUpRsvpForm } from './rsvp-form.js';

setUpCover();
startCountdown(document.querySelector('#countdown'));
setUpRsvpForm(document.querySelector('#rsvp-form'));
