const FLAKE_COUNT = 28;

/** Fills the container with a light, slow snowfall (skipped when reduced motion is preferred). */
export function letItSnow(container) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const flakes = Array.from({ length: FLAKE_COUNT }, () => {
    const flake = document.createElement('span');
    const duration = 14 + Math.random() * 16;
    flake.className = 'flake';
    flake.style.setProperty('--x', `${Math.random() * 100}%`);
    flake.style.setProperty('--size', `${2 + Math.random() * 4}px`);
    flake.style.setProperty('--opacity', (0.2 + Math.random() * 0.5).toFixed(2));
    flake.style.setProperty('--drift', `${(Math.random() - 0.5) * 6}rem`);
    flake.style.setProperty('--duration', `${duration.toFixed(1)}s`);
    // A negative delay starts each flake mid-fall, so the page doesn't open empty.
    flake.style.setProperty('--delay', `${(-Math.random() * duration).toFixed(1)}s`);
    return flake;
  });
  container.append(...flakes);
}
