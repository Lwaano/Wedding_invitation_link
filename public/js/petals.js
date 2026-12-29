import { isMotionWelcome } from './motion.js';

const PETAL_COUNT = 36;
const COLOURS = ['#14264b', '#4d6aa8', '#a9bfe8', '#ffffff'];

const randomBetween = (low, high) => low + Math.random() * (high - low);

/** Throws a burst of petals from a point on the screen. They remove themselves after falling. */
export function scatterPetals({ x, y }) {
  if (!isMotionWelcome()) return;
  for (let count = 0; count < PETAL_COUNT; count += 1) dropPetal(x, y);
}

/** Scatters petals from the middle of an element. */
export function scatterPetalsFrom(element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  scatterPetals({ x: left + width / 2, y: top + height / 2 });
}

function dropPetal(x, y) {
  const petal = document.createElement('span');
  petal.className = 'petal';
  petal.ariaHidden = 'true';
  petal.style.left = `${x}px`;
  petal.style.top = `${y}px`;
  petal.style.backgroundColor = COLOURS[Math.floor(Math.random() * COLOURS.length)];
  document.body.append(petal);

  const reach = Math.min(window.innerWidth, 900) / 2;
  const sideways = randomBetween(-reach, reach);
  const upwards = randomBetween(-260, -60);
  const spin = randomBetween(-540, 540);

  petal.animate([
    { transform: 'translate(0, 0) rotate(0deg) scale(0.4)', opacity: 1, easing: 'ease-out' },
    { transform: `translate(${sideways * 0.7}px, ${upwards}px) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.3, easing: 'ease-in' },
    { transform: `translate(${sideways}px, ${window.innerHeight}px) rotate(${spin}deg)`, opacity: 0.6 },
  ], { duration: randomBetween(2200, 3800) }).finished.finally(() => petal.remove());
}
