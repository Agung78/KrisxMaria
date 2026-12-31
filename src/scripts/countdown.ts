export function initCountdown(prefersReducedMotion: boolean): void {
  const countdownEl = document.getElementById('countdown');
  if (!countdownEl) return;

  const targetIso = countdownEl.dataset.target || '2027-02-08T11:00:00+08:00';
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) return;

  const cdDays = countdownEl.querySelector<HTMLElement>('[data-cd="days"]');
  const cdHours = countdownEl.querySelector<HTMLElement>('[data-cd="hours"]');
  const cdMinutes = countdownEl.querySelector<HTMLElement>('[data-cd="minutes"]');
  const cdSeconds = countdownEl.querySelector<HTMLElement>('[data-cd="seconds"]');
  let hasCountdownRun = false;
  let timer: number | undefined;

  function setCountdownUnit(el: HTMLElement | null | undefined, next: string) {
    if (!el || el.textContent === next) return;
    el.textContent = next;
    if (hasCountdownRun && !prefersReducedMotion) {
      el.classList.add('is-ticking');
      window.setTimeout(() => el.classList.remove('is-ticking'), 190);
    }
  }

  function updateCountdown() {
    if (!countdownEl) return;
    const diff = targetMs - Date.now();
    if (diff <= 0) {
      countdownEl.classList.add('is-arrived');
      countdownEl.textContent = 'Hari Bahagia Telah Tiba';
      stop();
      return;
    }
    const days = String(Math.floor(diff / 86_400_000)).padStart(2, '0');
    const hours = String(Math.floor((diff % 86_400_000) / 3_600_000)).padStart(2, '0');
    const minutes = String(Math.floor((diff % 3_600_000) / 60_000)).padStart(2, '0');
    const seconds = String(Math.floor((diff % 60_000) / 1_000)).padStart(2, '0');

    setCountdownUnit(cdDays, days);
    setCountdownUnit(cdHours, hours);
    setCountdownUnit(cdMinutes, minutes);
    setCountdownUnit(cdSeconds, seconds);
    hasCountdownRun = true;
  }

  function start() {
    if (timer !== undefined) return;
    updateCountdown();
    timer = window.setInterval(updateCountdown, 1000);
  }

  function stop() {
    if (timer === undefined) return;
    window.clearInterval(timer);
    timer = undefined;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      start();
    } else {
      stop();
    }
  });

  if (document.visibilityState === 'visible') {
    start();
  } else {
    updateCountdown();
  }
}
