import { startCountdown } from './countdown.js';
import { setUpCover } from './cover.js';
import { setUpRsvpForm } from './rsvp-form.js';
import { revealOnScroll, setUpQuickBar } from './scroll-effects.js';

setUpCover();
startCountdown(document.querySelector('#countdown'));
setUpRsvpForm(document.querySelector('#rsvp-form'));
setUpQuickBar(document.querySelector('#quick-bar'));
revealOnScroll();
