export interface AudioController {
  startFromGesture: () => void;
  pause: () => void;
  toggle: () => void;
}

const TARGET_VOLUME = 0.45;
const START_VOLUME = 0.02;
const RAMP_DURATION_MS = 900;

export function initAudio(prefersReducedMotion: boolean): AudioController {
  const audio = document.getElementById('bg-audio') as HTMLAudioElement | null;
  const toggleBtn = document.getElementById('audio-toggle') as HTMLButtonElement | null;

  if (!audio) {
    return {
      startFromGesture: () => undefined,
      pause: () => undefined,
      toggle: () => undefined,
    };
  }

  let userMuted = false;
  let pausedByVisibility = false;
  let rampRaf: number | null = null;

  function cancelRamp() {
    if (rampRaf !== null) {
      cancelAnimationFrame(rampRaf);
      rampRaf = null;
    }
  }

  function safeSetVolume(value: number) {
    if (!audio) return;
    try {
      audio.volume = Math.max(0, Math.min(1, value));
    } catch {
      // Some mobile browsers treat audio.volume as read-only
    }
  }

  function rampVolume() {
    if (!audio) return;
    cancelRamp();
    if (prefersReducedMotion) {
      safeSetVolume(TARGET_VOLUME);
      return;
    }
    safeSetVolume(START_VOLUME);
    const startTime = performance.now();
    const step = (now: number) => {
      if (!audio || audio.paused) {
        rampRaf = null;
        return;
      }
      const t = Math.min(1, (now - startTime) / RAMP_DURATION_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      safeSetVolume(START_VOLUME + (TARGET_VOLUME - START_VOLUME) * eased);
      if (t < 1) {
        rampRaf = requestAnimationFrame(step);
      } else {
        rampRaf = null;
      }
    };
    rampRaf = requestAnimationFrame(step);
  }

  function syncUi() {
    if (!audio || !toggleBtn) return;
    const isPlaying = !audio.paused && !audio.ended;
    toggleBtn.dataset.state = isPlaying ? 'playing' : 'paused';
    toggleBtn.setAttribute('aria-pressed', String(isPlaying));
    toggleBtn.setAttribute(
      'aria-label',
      isPlaying ? 'Jeda musik latar Gamelan Bali' : 'Putar musik latar Gamelan Bali',
    );
  }

  function playWithGentleFade() {
    if (!audio) return;
    if (prefersReducedMotion) {
      safeSetVolume(TARGET_VOLUME);
    } else {
      safeSetVolume(START_VOLUME);
    }
    // Call play() synchronously inside the caller's gesture stack
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          rampVolume();
        })
        .catch(() => {
          cancelRamp();
          syncUi();
        });
    } else {
      rampVolume();
    }
  }

  function startFromGesture() {
    if (!audio || userMuted || !audio.paused) return;
    pausedByVisibility = false;
    playWithGentleFade();
  }

  function pause() {
    if (!audio) return;
    cancelRamp();
    audio.pause();
  }

  function toggle() {
    if (!audio) return;
    if (!audio.paused && !audio.ended) {
      userMuted = true;
      pausedByVisibility = false;
      pause();
    } else {
      userMuted = false;
      pausedByVisibility = false;
      playWithGentleFade();
    }
  }

  audio.addEventListener('play', syncUi);
  audio.addEventListener('pause', () => {
    cancelRamp();
    syncUi();
  });
  audio.addEventListener('ended', () => {
    cancelRamp();
    syncUi();
  });

  toggleBtn?.addEventListener('click', toggle);

  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    if (document.hidden) {
      if (!audio.paused && !audio.ended) {
        pausedByVisibility = true;
        pause();
      }
    } else if (pausedByVisibility && !userMuted) {
      pausedByVisibility = false;
      playWithGentleFade();
    }
  });

  syncUi();

  return { startFromGesture, pause, toggle };
}
