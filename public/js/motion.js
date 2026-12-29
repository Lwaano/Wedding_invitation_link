/** False for guests who asked their device to reduce motion. */
export function isMotionWelcome() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
