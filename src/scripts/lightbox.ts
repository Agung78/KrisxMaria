export function initLightbox(): void {
  const lightbox = document.getElementById('portrait-lightbox') as HTMLDialogElement | null;
  const lightboxImg = document.getElementById('lightbox-img') as HTMLImageElement | null;
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev') as HTMLButtonElement | null;
  const lightboxNext = document.getElementById('lightbox-next') as HTMLButtonElement | null;

  if (!lightbox || !lightboxImg) return;

  const triggers = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-lightbox-trigger]'),
  ).sort((a, b) => Number(a.dataset.portraitIndex ?? 0) - Number(b.dataset.portraitIndex ?? 0));

  if (triggers.length === 0) return;

  let currentIndex = 0;
  let lastTrigger: HTMLButtonElement | null = null;
  let supportsDisplayTransition: boolean | undefined;

  function canTransitionDisplay(): boolean {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit(): boolean {
    return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
  }

  async function closeTopLayer(dialog: HTMLDialogElement) {
    if (!dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => window.setTimeout(r, 2000)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  function showSlide(index: number) {
    if (!lightboxImg) return;
    const total = triggers.length;
    currentIndex = ((index % total) + total) % total;
    const trigger = triggers[currentIndex];
    const innerImg = trigger.querySelector('img');
    if (!innerImg) return;

    const src = innerImg.currentSrc || innerImg.src;
    const caption = trigger.dataset.lightboxCaption || innerImg.alt || '';
    lightboxImg.src = src;
    lightboxImg.alt = caption;
    if (innerImg.naturalWidth && innerImg.naturalHeight) {
      lightboxImg.width = innerImg.naturalWidth;
      lightboxImg.height = innerImg.naturalHeight;
    }
    if (lightboxCaption) lightboxCaption.textContent = caption;
    if (lightboxCounter) lightboxCounter.textContent = `${currentIndex + 1} / ${total}`;

    const hideNav = total <= 1;
    if (lightboxPrev) lightboxPrev.hidden = hideNav;
    if (lightboxNext) lightboxNext.hidden = hideNav;
  }

  triggers.forEach((trigger, idx) => {
    trigger.addEventListener('click', () => {
      lastTrigger = trigger;
      showSlide(idx);
      lightbox.removeAttribute('data-closing');
      lightbox.showModal();
    });
  });

  lightboxPrev?.addEventListener('click', () => showSlide(currentIndex - 1));
  lightboxNext?.addEventListener('click', () => showSlide(currentIndex + 1));

  lightboxClose?.addEventListener('click', () => {
    void closeTopLayer(lightbox);
  });

  lightbox.addEventListener('close', () => {
    lastTrigger?.focus({ preventScroll: true });
  });

  lightbox.addEventListener('keydown', (ev) => {
    if (!lightbox.open) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      void closeTopLayer(lightbox);
      return;
    }
    if (triggers.length <= 1) return;
    if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      showSlide(currentIndex + 1);
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      showSlide(currentIndex - 1);
    }
  });

  // Touch swipe navigation inside open lightbox
  let swipeStartX = 0;
  let swipeStartY = 0;
  let swiping = false;

  lightbox.addEventListener(
    'touchstart',
    (ev) => {
      if (!lightbox.open || ev.touches.length !== 1) return;
      swipeStartX = ev.touches[0].clientX;
      swipeStartY = ev.touches[0].clientY;
      swiping = true;
    },
    { passive: true },
  );

  lightbox.addEventListener(
    'touchend',
    (ev) => {
      if (!swiping || !lightbox.open || triggers.length <= 1) return;
      swiping = false;
      const touch = ev.changedTouches[0];
      const dx = touch.clientX - swipeStartX;
      const dy = Math.abs(touch.clientY - swipeStartY);
      if (Math.abs(dx) >= 44 && Math.abs(dx) > dy * 1.2) {
        showSlide(dx < 0 ? currentIndex + 1 : currentIndex - 1);
      }
    },
    { passive: true },
  );

  // Route Esc / native close requests through closeTopLayer so Firefox/Safari animate exit
  lightbox.addEventListener('cancel', (ev) => {
    if (!supportsTopLayerExit()) {
      ev.preventDefault();
      void closeTopLayer(lightbox);
    }
  });

  // Fallback light-dismiss for browsers without <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e: PointerEvent, dialog: HTMLDialogElement) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    lightbox.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, lightbox);
    });
    lightbox.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, lightbox)) {
        void closeTopLayer(lightbox);
      }
    });
  }
}
