export type CalligraphyTrigger = 'immediate' | 'hero' | 'scroll';

export interface CalligraphyController {
  play: (trigger: CalligraphyTrigger, immediate?: boolean) => void;
  reset: (trigger: CalligraphyTrigger) => void;
}

const SPEED_PX_PER_SEC = 420;
const MIN_DURATION_MS = 90;
const MAX_DURATION_MS = 850;
const DEFAULT_EASE = 'cubic-bezier(0.37, 0, 0.63, 1)';

export function initCalligraphy(prefersReducedMotion: boolean): CalligraphyController {
  const svgs = Array.from(document.querySelectorAll<SVGSVGElement>('svg[data-calligraphy]'));
  const activeAnimations = new WeakMap<SVGSVGElement, Animation[]>();

  function cancelSvg(svg: SVGSVGElement) {
    const existing = activeAnimations.get(svg);
    if (existing) {
      for (const anim of existing) anim.cancel();
      activeAnimations.set(svg, []);
    }
  }

  function showCompleted(svg: SVGSVGElement) {
    cancelSvg(svg);
    const paths = Array.from(svg.querySelectorAll<SVGPathElement>('.mask-path'));
    for (const path of paths) {
      path.style.removeProperty('stroke-dasharray');
      path.style.strokeDashoffset = '0';
    }
    svg.classList.add('ink-ready');
  }

  function resetSvg(svg: SVGSVGElement) {
    cancelSvg(svg);
    svg.classList.remove('ink-ready');
    const paths = Array.from(svg.querySelectorAll<SVGPathElement>('.mask-path'));
    for (const path of paths) {
      const len = path.getTotalLength();
      path.style.strokeDasharray = `${len}`;
      path.style.strokeDashoffset = `${len}`;
    }
  }

  function runSvg(svg: SVGSVGElement, initialDelayMs: number) {
    cancelSvg(svg);
    const paths = Array.from(svg.querySelectorAll<SVGPathElement>('.mask-path'));
    const animations: Animation[] = [];
    let cursorMs = initialDelayMs;

    // Initialize every dash length before revealing .artwork to prevent a 1-frame flash
    const measurements = paths.map((path) => {
      const len = path.getTotalLength();
      path.style.strokeDasharray = `${len}`;
      path.style.strokeDashoffset = `${len}`;
      return { path, len };
    });

    for (const { path, len } of measurements) {
      const pause = Number(path.dataset.pause ?? '60');
      const easing = path.dataset.ease || DEFAULT_EASE;
      const duration = Math.min(
        MAX_DURATION_MS,
        Math.max(MIN_DURATION_MS, (len / SPEED_PX_PER_SEC) * 1000),
      );

      const anim = path.animate(
        [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
        {
          duration,
          delay: cursorMs + pause,
          easing,
          fill: 'forwards',
        },
      );
      animations.push(anim);
      cursorMs += pause + duration;
    }

    activeAnimations.set(svg, animations);
    svg.classList.add('ink-ready');
  }

  if (prefersReducedMotion) {
    for (const svg of svgs) showCompleted(svg);
    return {
      play: () => undefined,
      reset: () => undefined,
    };
  }

  const getByTrigger = (trigger: CalligraphyTrigger) =>
    svgs.filter((svg) => svg.dataset.calligraphyTrigger === trigger);

  // Skip animating the gate cover if user deep-linked directly to an inner section
  const hasInnerHash = Boolean(window.location.hash && window.location.hash !== '#sampul');

  for (const svg of getByTrigger('immediate')) {
    if (hasInnerHash) {
      showCompleted(svg);
    } else {
      runSvg(svg, 180);
    }
  }

  // Trigger footer calligraphy once when scrolled into view
  const scrollSvgs = getByTrigger('scroll');
  if (scrollSvgs.length > 0) {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && entry.target instanceof SVGSVGElement) {
              runSvg(entry.target, 120);
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.25 },
      );
      for (const svg of scrollSvgs) observer.observe(svg);
    } else {
      for (const svg of scrollSvgs) showCompleted(svg);
    }
  }

  return {
    play(trigger: CalligraphyTrigger, immediate = false) {
      const targets = getByTrigger(trigger);
      for (const svg of targets) {
        if (immediate) {
          showCompleted(svg);
        } else {
          runSvg(svg, trigger === 'hero' ? 220 : 180);
        }
      }
    },
    reset(trigger: CalligraphyTrigger) {
      for (const svg of getByTrigger(trigger)) {
        resetSvg(svg);
      }
    },
  };
}
