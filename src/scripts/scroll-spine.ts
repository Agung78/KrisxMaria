export function initScrollSpine(prefersReducedMotion: boolean): { syncAria: () => void } {
  // Continuous scroll progress fallback (for browsers without animation-timeline: scroll())
  if (!CSS.supports('animation-timeline: scroll(root)') && !prefersReducedMotion) {
    let ticking = false;
    const syncScrollProgress = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      document.documentElement.style.setProperty('--scroll-p', progress.toFixed(4));
      ticking = false;
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(syncScrollProgress);
        }
      },
      { passive: true },
    );
    syncScrollProgress();
  }

  // Persistent woven Songket spine active chapter tracking
  const railLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[data-rail-link]'),
  );
  const supportsScrollTargetGroup = CSS.supports('scroll-target-group: auto');

  let syncAria = () => undefined;

  if (supportsScrollTargetGroup) {
    for (const link of railLinks) link.classList.remove('is-active');

    syncAria = () => {
      const currentLink = document.querySelector<HTMLAnchorElement>('.rail-nav a:target-current');
      for (const link of railLinks) {
        if (link === currentLink) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    };
    syncAria();
    document.addEventListener('scrollend', syncAria);
  } else {
    const sections = railLinks
      .map((link) => {
        const id = link.dataset.railLink;
        return id ? document.getElementById(id) : null;
      })
      .filter((el): el is HTMLElement => Boolean(el));

    if ('IntersectionObserver' in window && sections.length > 0) {
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          if (visible.length === 0) return;
          const activeId = visible[0].target.id;
          for (const link of railLinks) {
            const isMatch = link.dataset.railLink === activeId;
            link.classList.toggle('is-active', isMatch);
            if (isMatch) {
              link.setAttribute('aria-current', 'true');
            } else {
              link.removeAttribute('aria-current');
            }
          }
        },
        {
          rootMargin: '-28% 0px -48% 0px',
          threshold: [0.1, 0.35, 0.65],
        },
      );

      for (const sec of sections) observer.observe(sec);
    }
  }

  return { syncAria };
}
