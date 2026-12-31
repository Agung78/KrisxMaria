export function initReveals(prefersReducedMotion: boolean): { markInViewport: () => void } {
  const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));

  function markInViewport() {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    for (const el of revealEls) {
      if (el.classList.contains('is-in')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 1.02) {
        el.classList.add('is-in');
      }
    }
  }

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    for (const el of revealEls) el.classList.add('is-in');
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealObserver.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.02,
        rootMargin: '0px 0px -4% 0px',
      },
    );

    for (const el of revealEls) revealObserver.observe(el);
    window.addEventListener('hashchange', () => requestAnimationFrame(markInViewport));
    requestAnimationFrame(markInViewport);
    window.setTimeout(markInViewport, 1400);
  }

  return { markInViewport };
}
