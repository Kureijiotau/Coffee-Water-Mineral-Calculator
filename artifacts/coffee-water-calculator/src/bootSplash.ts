// The splash is already painting in the HTML while React starts. Wait only for
// the rest of its opening movement, then dock at the actual responsive header.
export function dockBootSplash() {
  const splash = document.getElementById('boot-splash');
  if (!splash) return;
  const mark = document.querySelector<HTMLElement>('.watermancer-header__mark');
  const art = splash.querySelector<SVGSVGElement>('.boot-art');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!mark || !art || !art.animate || motion.matches || splash.hasAttribute('data-returning')) {
    splash.remove();
    return;
  }

  let reveal: Animation | undefined;
  const events = new AbortController();
  const elapsed = Number(splash.querySelector('.boot-ion')?.getAnimations()[0]?.currentTime ?? 0);
  const timer = window.setTimeout(land, Math.max(0, 1450 - elapsed));
  function dismiss() {
    window.clearTimeout(timer);
    events.abort();
    reveal?.cancel();
    splash?.remove();
  }
  // Skip on input, or if the original landing position is no longer valid.
  const options = { signal: events.signal };
  splash.addEventListener('click', dismiss, options);
  motion.addEventListener('change', dismiss, options);
  for (const event of ['keydown', 'wheel', 'resize', 'pagehide', 'scroll']) {
    window.addEventListener(event, dismiss, options);
  }

  function land() {
    if (!mark || !art || !splash) return;
    const to = mark.getBoundingClientRect();
    const from = art.getBoundingClientRect();
    if (!to.width || !from.width || to.bottom <= 0 || to.top >= window.innerHeight) {
      dismiss();
      return;
    }
    const x = to.left + to.width / 2 - (from.left + from.width / 2);
    const y = to.top + to.height / 2 - (from.top + from.height / 2);
    const scale = Math.max(to.width, to.height) / from.width;
    const atHeader = (factor: number) => `translate(${x}px,${y}px) scale(${factor * scale})`;
    const duration = 1160;
    splash.querySelector('.boot-title')?.animate(
      { opacity: [1, 0], transform: ['translateY(0)', 'translateY(6px)'] },
      { duration: 320, fill: 'forwards' },
    );
    splash.querySelector('.boot-sky')?.animate({ opacity: [1, 0] },
      { delay: 160, duration: 750, easing: 'ease-in-out', fill: 'forwards' });
    splash.querySelector('.boot-magic')?.animate({ opacity: [1, 0] },
      { delay: 575, duration: 315, fill: 'forwards' });
    // Ease into position, compress just a touch, then settle onto the painted mark.
    const flight = art.animate([
      { transform: 'translate(0,0) scale(1)', easing: 'cubic-bezier(.48,.02,.26,1)' },
      { transform: atHeader(.935), offset: .82, easing: 'ease-out' },
      { opacity: 1, offset: .9 },
      { transform: atHeader(1), opacity: 0 },
    ], { duration, fill: 'forwards' });
    // Blend out the last few pixels where the header crops or lightens the artwork.
    reveal = mark.animate([
      { visibility: 'visible', opacity: 0 },
      { visibility: 'visible', opacity: 1 },
    ], { delay: duration * .9, duration: duration * .1, fill: 'forwards' });
    flight.onfinish = dismiss;
  }
}
