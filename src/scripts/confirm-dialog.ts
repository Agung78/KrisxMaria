export interface ConfirmSummaryItem {
  label: string;
  value: string;
}

export interface ConfirmDialogOptions {
  title: string;
  description?: string;
  summary?: ConfirmSummaryItem[];
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

async function closeDialogWithAnimation(dialog: HTMLDialogElement): Promise<void> {
  if (!dialog.open) return;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReducedMotion) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => window.setTimeout(resolve, 260)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }

  dialog.close();
}

export function openConfirmDialog(
  dialogId: string,
  options: ConfirmDialogOptions,
): Promise<boolean> {
  const dialog = document.getElementById(dialogId) as HTMLDialogElement | null;
  if (!dialog || typeof dialog.showModal !== 'function') {
    const fallbackText = options.description
      ? `${options.title}\n\n${options.description}`
      : options.title;
    return Promise.resolve(window.confirm(fallbackText));
  }

  const titleEl = dialog.querySelector<HTMLElement>('[data-confirm-title]');
  const descEl = dialog.querySelector<HTMLElement>('[data-confirm-desc]');
  const summaryEl = dialog.querySelector<HTMLElement>('[data-confirm-summary]');
  const cancelBtn = dialog.querySelector<HTMLButtonElement>('[data-confirm-cancel]');
  const okBtn = dialog.querySelector<HTMLButtonElement>('[data-confirm-ok]');

  if (titleEl) {
    titleEl.textContent = options.title;
  }

  if (descEl) {
    const desc = options.description?.trim() ?? '';
    descEl.textContent = desc;
    descEl.hidden = desc.length === 0;
  }

  if (summaryEl) {
    summaryEl.replaceChildren();
    const items = options.summary ?? [];
    if (items.length === 0) {
      summaryEl.hidden = true;
    } else {
      summaryEl.hidden = false;
      for (const item of items) {
        const row = document.createElement('div');
        row.className = 'confirm-summary-row';

        const dt = document.createElement('dt');
        dt.textContent = item.label;

        const dd = document.createElement('dd');
        dd.textContent = item.value;

        row.appendChild(dt);
        row.appendChild(dd);
        summaryEl.appendChild(row);
      }
    }
  }

  if (cancelBtn) {
    const span = cancelBtn.querySelector('span');
    if (span) span.textContent = options.cancelLabel ?? 'Batal';
    else cancelBtn.textContent = options.cancelLabel ?? 'Batal';
  }

  if (okBtn) {
    okBtn.className = options.danger
      ? 'btn-danger-solid confirm-ok'
      : 'btn-gold confirm-ok';
    const span = okBtn.querySelector('span');
    if (span) span.textContent = options.confirmLabel ?? 'Ya, Lanjutkan';
    else okBtn.textContent = options.confirmLabel ?? 'Ya, Lanjutkan';
  }

  return new Promise<boolean>((resolve) => {
    let settled = false;

    const cleanup = () => {
      okBtn?.removeEventListener('click', onOk);
      cancelBtn?.removeEventListener('click', onCancel);
      dialog.removeEventListener('cancel', onNativeCancel);
      dialog.removeEventListener('pointerdown', onBackdropPointerDown);
    };

    const finish = (result: boolean) => {
      if (settled) return;
      settled = true;
      cleanup();
      void closeDialogWithAnimation(dialog).finally(() => {
        resolve(result);
      });
    };

    const onOk = () => finish(true);
    const onCancel = () => finish(false);
    const onNativeCancel = (ev: Event) => {
      ev.preventDefault();
      finish(false);
    };
    const onBackdropPointerDown = (ev: PointerEvent) => {
      if (ev.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      const inside =
        ev.clientX >= r.left &&
        ev.clientX <= r.right &&
        ev.clientY >= r.top &&
        ev.clientY <= r.bottom;
      if (!inside) {
        finish(false);
      }
    };

    okBtn?.addEventListener('click', onOk);
    cancelBtn?.addEventListener('click', onCancel);
    dialog.addEventListener('cancel', onNativeCancel);
    dialog.addEventListener('pointerdown', onBackdropPointerDown);

    dialog.removeAttribute('data-closing');
    if (!dialog.open) {
      dialog.showModal();
    }

    if (options.danger) {
      cancelBtn?.focus();
    } else {
      okBtn?.focus();
    }
  });
}
