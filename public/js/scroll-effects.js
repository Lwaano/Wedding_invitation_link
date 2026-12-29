/** Lets elements marked data-reveal arrive as they scroll into view. */
export function revealOnScroll() {
  // Only now are they hidden, so everything stays visible if this script cannot run.
  document.documentElement.classList.add('can-reveal');

  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('is-revealed');
      observer.unobserve(target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });

  for (const element of document.querySelectorAll('[data-reveal], .programme li')) {
    observer.observe(element);
  }
}

/** Shows the shortcut bar between the opening screen and the reply form, where it is useful. */
export function setUpQuickBar(bar) {
  const areasWithoutBar = new Set();

  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (isIntersecting) areasWithoutBar.add(target);
      else areasWithoutBar.delete(target);
    }
    const isShown = areasWithoutBar.size === 0;
    bar.classList.toggle('quick-bar--shown', isShown);
    bar.inert = !isShown;
  });

  for (const area of document.querySelectorAll('.hero, #rsvp, .footer')) observer.observe(area);
}
