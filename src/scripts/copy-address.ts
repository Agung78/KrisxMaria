interface CommandEventLike extends Event {
  readonly command: string;
  readonly source: Element | null;
}

type LegacyDoc = Document & {
  execCommand?: (commandId: string) => boolean;
};

function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    const legacyExec = (document as LegacyDoc).execCommand;
    return typeof legacyExec === 'function' ? legacyExec.call(document, 'copy') : false;
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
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
      ? 'Alamat disalin ke papan klip.'
      : 'Tidak dapat menyalin alamat secara otomatis.';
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
    try {
      await navigator.clipboard.writeText(text);
      reportCopy(button, true);
    } catch {
      reportCopy(button, legacyCopy(text));
    }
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
