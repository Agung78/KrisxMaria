export interface GateController {
  openGate: (immediate?: boolean) => void;
  closeGate: () => void;
}

interface GateOptions {
  prefersReducedMotion: boolean;
  onOpened?: (immediate: boolean) => void;
  onClosed?: () => void;
}

export function initGate({ prefersReducedMotion, onOpened, onClosed }: GateOptions): GateController {
  const gate = document.getElementById('sampul');
  const songketRail = document.getElementById('songket-rail') as (HTMLElement & { inert: boolean }) | null;
  const inviteMain = document.getElementById('invite-main') as (HTMLElement & { inert: boolean }) | null;
  const openBtn = document.getElementById('open-gate-btn');
  const replayBtn = document.getElementById('replay-gate-btn');
  const openingSpread = document.getElementById('sampul-dalam');
  const skipLink = document.querySelector<HTMLAnchorElement>('.skip-link');

  if (!gate) {
    return {
      openGate: () => undefined,
      closeGate: () => undefined,
    };
  }

  let isOpen = false;
  let isClosing = false;
  let closeRaf: number | null = null;
  let closeFinishTimer: number | undefined;
  let suppressFocusPeek = false;
  let revealTimer: number | undefined;
  let animCleanupTimer: number | undefined;

  // Temporary will-change lifecycle: only set while animating or dragging
  function beginGateAnimation() {
    if (!gate) return;
    gate.classList.add('is-animating');
    window.clearTimeout(animCleanupTimer);
    animCleanupTimer = window.setTimeout(() => {
      gate.classList.remove('is-animating');
    }, 1100);
  }

  function cancelPendingClose() {
    if (closeRaf !== null) {
      cancelAnimationFrame(closeRaf);
      closeRaf = null;
    }
    if (closeFinishTimer !== undefined) {
      window.clearTimeout(closeFinishTimer);
      closeFinishTimer = undefined;
    }
    isClosing = false;
    gate?.classList.remove('is-closing');
    document.body.classList.remove('gate-closing');
  }

  function finishCloseGate() {
    if (!isClosing || !gate) return;
    if (closeRaf !== null) {
      cancelAnimationFrame(closeRaf);
      closeRaf = null;
    }
    if (closeFinishTimer !== undefined) {
      window.clearTimeout(closeFinishTimer);
      closeFinishTimer = undefined;
    }
    window.clearTimeout(animCleanupTimer);
    isClosing = false;
    gate.classList.remove('is-closing', 'is-animating');
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.body.classList.add('gate-locked');
    document.body.classList.remove('gate-closing');
    if (openingSpread && !prefersReducedMotion) {
      openingSpread.classList.remove('is-revealed');
    }
    suppressFocusPeek = true;
    openBtn?.focus({ preventScroll: true });
    suppressFocusPeek = false;
    onClosed?.();
  }

  function endGateAnimationOnTransition(ev: TransitionEvent) {
    if (
      ev.propertyName === 'transform' &&
      ev.target instanceof Element &&
      ev.target.classList.contains('gate-leaf--left')
    ) {
      if (isClosing) {
        finishCloseGate();
      } else {
        window.clearTimeout(animCleanupTimer);
        gate?.classList.remove('is-animating');
      }
    }
  }
  gate.addEventListener('transitionend', endGateAnimationOnTransition);

  // Subtle gold-foil specular light-catch on fine pointers only (stops when open or hidden)
  const canHoverFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let foilRaf: number | null = null;
  let targetPx = 0;
  let targetPy = 0;
  let currentPx = 0;
  let currentPy = 0;

  function stepFoilLight() {
    if (!gate || isOpen || document.visibilityState !== 'visible') {
      foilRaf = null;
      return;
    }
    currentPx += (targetPx - currentPx) * 0.1;
    currentPy += (targetPy - currentPy) * 0.1;
    gate.style.setProperty('--gate-px', currentPx.toFixed(3));
    gate.style.setProperty('--gate-py', currentPy.toFixed(3));

    if (Math.abs(targetPx - currentPx) > 0.004 || Math.abs(targetPy - currentPy) > 0.004) {
      foilRaf = requestAnimationFrame(stepFoilLight);
    } else {
      foilRaf = null;
    }
  }

  function scheduleFoilLight() {
    if (!canHoverFine || prefersReducedMotion || isOpen || document.visibilityState !== 'visible') {
      return;
    }
    if (foilRaf === null) {
      foilRaf = requestAnimationFrame(stepFoilLight);
    }
  }

  function stopFoilLight() {
    if (foilRaf !== null) {
      cancelAnimationFrame(foilRaf);
      foilRaf = null;
    }
  }

  if (canHoverFine && !prefersReducedMotion) {
    gate.addEventListener(
      'pointermove',
      (ev) => {
        if (isOpen || ev.pointerType !== 'mouse') return;
        const w = window.innerWidth || 1;
        const h = window.innerHeight || 1;
        targetPx = Math.max(-1, Math.min(1, (ev.clientX / w) * 2 - 1));
        targetPy = Math.max(-1, Math.min(1, (ev.clientY / h) * 2 - 1));
        scheduleFoilLight();
      },
      { passive: true },
    );

    gate.addEventListener('pointerleave', () => {
      targetPx = 0;
      targetPy = 0;
      scheduleFoilLight();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') {
        stopFoilLight();
      } else if (!isOpen) {
        scheduleFoilLight();
      }
    });
  }

  function revealOpening(immediate = false) {
    if (!openingSpread) return;
    if (revealTimer) {
      window.clearTimeout(revealTimer);
      revealTimer = undefined;
    }
    if (immediate || prefersReducedMotion) {
      openingSpread.classList.add('is-revealed');
      return;
    }
    revealTimer = window.setTimeout(() => {
      openingSpread.classList.add('is-revealed');
    }, 140);
  }

  function openGate(immediate = false) {
    if (!gate) return;
    if (isClosing) {
      cancelPendingClose();
    }
    if (isOpen) return;
    isOpen = true;
    stopFoilLight();
    gate.classList.remove('is-peeking', 'is-dragging');
    gate.style.removeProperty('--gate-drag');
    if (!immediate && !prefersReducedMotion) {
      beginGateAnimation();
    }
    gate.classList.add('is-open');
    document.body.classList.remove('gate-locked');
    gate.setAttribute('aria-hidden', 'true');
    gate.inert = true;
    if (songketRail) songketRail.inert = false;
    if (inviteMain) inviteMain.inert = false;
    revealOpening(immediate);
    if (openingSpread) {
      openingSpread.focus({ preventScroll: true });
    }
    onOpened?.(immediate);
  }

  function closeGate() {
    if (!gate || !isOpen || isClosing) return;
    isClosing = true;
    isOpen = false;
    gate.style.removeProperty('--gate-drag');
    gate.classList.remove('is-peeking', 'is-dragging');
    gate.removeAttribute('aria-hidden');
    gate.inert = false;
    if (songketRail) songketRail.inert = true;
    if (inviteMain) inviteMain.inert = true;
    gate.classList.add('is-closing');
    document.body.classList.add('gate-closing');
    if (!prefersReducedMotion) {
      beginGateAnimation();
    }
    void gate.offsetWidth;
    closeRaf = requestAnimationFrame(() => {
      closeRaf = null;
      gate.classList.remove('is-open');
    });
    closeFinishTimer = window.setTimeout(
      finishCloseGate,
      prefersReducedMotion ? 220 : 1020,
    );
  }

  // Initial progressive locking (keeps content readable with JS disabled)
  const hasInnerHash = Boolean(window.location.hash && window.location.hash !== '#sampul');
  if (hasInnerHash) {
    openGate(true);
    const hashTarget = document.getElementById(window.location.hash.slice(1));
    if (hashTarget) {
      requestAnimationFrame(() => {
        hashTarget.scrollIntoView({ behavior: 'instant', block: 'start' });
      });
    }
  } else {
    document.body.classList.add('gate-locked');
    if (songketRail) songketRail.inert = true;
    if (inviteMain) inviteMain.inert = true;
  }

  // Hover/focus anticipation ("crack open")
  if (openBtn && !prefersReducedMotion) {
    const startPeek = () => {
      if (!isOpen && !isClosing && !suppressFocusPeek) gate.classList.add('is-peeking');
    };
    const endPeek = () => {
      gate.classList.remove('is-peeking');
    };
    openBtn.addEventListener('pointerenter', (ev) => {
      if (ev.pointerType === 'mouse') startPeek();
    });
    openBtn.addEventListener('pointerleave', endPeek);
    openBtn.addEventListener('focus', () => {
      if (openBtn.matches(':focus-visible')) startPeek();
    });
    openBtn.addEventListener('blur', endPeek);
  }

  // Interactive touch / pointer drag-to-part gesture (upward or outward)
  let dragging = false;
  let dragPointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let dragProgress = 0;
  let dragRaf: number | null = null;

  function applyDragProgress() {
    dragRaf = null;
    if (!gate || !dragging) return;
    gate.style.setProperty('--gate-drag', dragProgress.toFixed(4));
  }

  function finishDrag(shouldOpen: boolean) {
    if (!dragging || !gate) return;
    dragging = false;
    dragPointerId = null;
    if (dragRaf !== null) {
      cancelAnimationFrame(dragRaf);
      dragRaf = null;
    }
    gate.classList.remove('is-dragging');
    if (shouldOpen) {
      openGate(false);
    } else {
      beginGateAnimation();
      gate.style.removeProperty('--gate-drag');
    }
    dragProgress = 0;
  }

  if (!prefersReducedMotion) {
    gate.addEventListener('pointerdown', (ev) => {
      if (isOpen || isClosing || ev.button > 0) return;
      if (ev.target instanceof Element && ev.target.closest('#open-gate-btn')) {
        return; // Keep 1-tap button activation instantaneous
      }
      dragging = true;
      dragPointerId = ev.pointerId;
      startX = ev.clientX;
      startY = ev.clientY;
      dragProgress = 0;
      gate.classList.remove('is-peeking');
      gate.classList.add('is-dragging');
      try {
        gate.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
    });

    gate.addEventListener('pointermove', (ev) => {
      if (!dragging || ev.pointerId !== dragPointerId) return;
      const dyUp = Math.max(0, startY - ev.clientY);
      const dxOut = Math.abs(ev.clientX - startX);
      const raw = Math.max(dyUp / 180, dxOut / 180);
      dragProgress = Math.max(0, Math.min(1, raw));
      if (dragRaf === null) {
        dragRaf = requestAnimationFrame(applyDragProgress);
      }
    });

    gate.addEventListener('pointerup', (ev) => {
      if (!dragging || ev.pointerId !== dragPointerId) return;
      finishDrag(dragProgress >= 0.26);
    });

    gate.addEventListener('pointercancel', (ev) => {
      if (!dragging || ev.pointerId !== dragPointerId) return;
      finishDrag(false);
    });
  }

  openBtn?.addEventListener('click', () => openGate(false));
  replayBtn?.addEventListener('click', closeGate);

  skipLink?.addEventListener('click', () => {
    if (document.body.classList.contains('gate-locked')) {
      openGate(true);
    }
  });

  // Allow Escape to open the gate when it is the active modal threshold
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !isOpen && !isClosing && !gate.inert) {
      ev.preventDefault();
      openGate(false);
    }
  });

  return { openGate, closeGate };
}
