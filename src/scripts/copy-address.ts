import { copyText } from './clipboard';

interface CommandEventLike extends Event {
  readonly command: string;
  readonly source: Element | null;
}

export function initCopyAddress(): void {
  const copyTimers = new WeakMap<HTMLButtonElement, number>();
  let lastCopyAnnouncement = '';

  function reportCopy(button: HTMLButtonElement, ok: boolean) {
    const defaultLabel = button.dataset.copyLabel || 'Salin Alamat';
    const labelEl = button.querySelector<HTMLElement>('.copy-addr-text');
    const statusEl = button.nextElementSibling as HTMLElement | null;

    const prevTimer = copyTimers.get(button);
    if (prevTimer) window.clearTimeout(prevTimer);

    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    if (labelEl) labelEl.textContent = ok ? 'Tersalin' : 'Gagal menyalin';

    let announcement = ok
      ? 'Alamat sudah disalin.'
      : 'Alamat tidak dapat disalin otomatis.';
    if (announcement === lastCopyAnnouncement) {
      announcement += '\u00A0';
    }
    lastCopyAnnouncement = announcement;

    if (statusEl && statusEl.hasAttribute('data-copy-status')) {
      statusEl.textContent = '';
      requestAnimationFrame(() => {
        statusEl.textContent = announcement;
      });
    }

    copyTimers.set(
      button,
      window.setTimeout(() => {
        button.removeAttribute('data-copied');
        button.removeAttribute('data-failed');
        if (labelEl) labelEl.textContent = defaultLabel;
        if (statusEl && statusEl.hasAttribute('data-copy-status')) {
          statusEl.textContent = '';
        }
      }, 2200),
    );
  }

  async function copyFromTarget(button: HTMLButtonElement, target: HTMLElement) {
    const text =
      target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
        ? target.value
        : target.innerText.trim();
    if (!text) return;
    const ok = await copyText(text);
    reportCopy(button, ok);
  }

  if ('CommandEvent' in window) {
    document.addEventListener(
      'command',
      (ev) => {
        const commandEvent = ev as CommandEventLike;
        if (commandEvent.command !== '--copy') return;
        const button = commandEvent.source;
        const target = commandEvent.target;
        if (button instanceof HTMLButtonElement && target instanceof HTMLElement) {
          void copyFromTarget(button, target);
        }
      },
      true,
    );
  } else {
    document.addEventListener('click', (ev) => {
      if (ev.defaultPrevented) return;
      const targetEl = ev.target instanceof Element ? ev.target : null;
      const button = targetEl?.closest<HTMLButtonElement>('button[command="--copy"]');
      if (!button) return;
      const targetId = button.getAttribute('commandfor');
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) void copyFromTarget(button, target);
    });
  }
}
