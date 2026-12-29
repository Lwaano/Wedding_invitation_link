import { isMotionWelcome } from './motion.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function startCountdown(element) {
  const startsAt = new Date(element.dataset.startsAt).getTime();

  function update() {
    const remaining = startsAt - Date.now();
    if (remaining <= 0) {
      element.hidden = true;
      clearInterval(timer);
      return;
    }
    for (const [unit, value] of Object.entries(splitDuration(remaining))) {
      showNumber(element.querySelector(`[data-unit="${unit}"]`), String(value));
    }
  }

  const timer = setInterval(update, SECOND);
  update();
}

function showNumber(element, text) {
  if (element.textContent === text) return;
  element.textContent = text;
  if (!isMotionWelcome()) return;
  element.animate([
    { transform: 'translateY(-35%)', opacity: 0 },
    { transform: 'translateY(0)', opacity: 1 },
  ], { duration: 280, easing: 'ease-out' });
}

function splitDuration(milliseconds) {
  return {
    days: Math.floor(milliseconds / DAY),
    hours: Math.floor((milliseconds % DAY) / HOUR),
    minutes: Math.floor((milliseconds % HOUR) / MINUTE),
    seconds: Math.floor((milliseconds % MINUTE) / SECOND),
  };
}
