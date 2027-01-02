import { openConfirmDialog, type ConfirmSummaryItem } from './confirm-dialog';

type RsvpEntry = {
  id: number;
  guest_name: string;
  attendance: 'hadir' | 'tidak_hadir' | 'ragu';
  guest_count: number;
  event_choice: 'sakramen' | 'resepsi' | 'keduanya' | 'none';
  message: string;
  created_at: string;
};

type RsvpSummary = {
  totalResponses: number;
  attendingCount: number;
  attendingGuests: number;
  wishesCount: number;
};

type WishFilter = 'all' | 'hadir' | 'with_message';

const ATTENDANCE_LABEL: Record<RsvpEntry['attendance'], string> = {
  hadir: 'Hadir',
  tidak_hadir: 'Tidak Hadir',
  ragu: 'Masih Ragu',
};

const EVENT_LABEL: Record<RsvpEntry['event_choice'], string> = {
  sakramen: 'Sakramen',
  resepsi: 'Resepsi',
  keduanya: 'Sakramen & Resepsi',
  none: '',
};

const rtfId =
  typeof Intl !== 'undefined' && 'RelativeTimeFormat' in Intl
    ? new Intl.RelativeTimeFormat('id-ID', { numeric: 'auto' })
    : null;

function formatRelativeId(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return rtfId ? rtfId.format(-diffMin, 'minute') : `${diffMin} menit lalu`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return rtfId ? rtfId.format(-diffHr, 'hour') : `${diffHr} jam lalu`;
  }
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) {
    return rtfId ? rtfId.format(-diffDay, 'day') : `${diffDay} hari lalu`;
  }
  return new Date(t).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function createTimeoutSignal(ms: number): AbortSignal | undefined {
  return typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
    ? AbortSignal.timeout(ms)
    : undefined;
}

function createWishArticle(entry: RsvpEntry, isHighlighted: boolean): HTMLElement {
  const article = document.createElement('article');
  article.className = isHighlighted ? 'wish-entry wish-entry--new' : 'wish-entry';

  const meta = document.createElement('div');
  meta.className = 'wish-meta';

  const name = document.createElement('span');
  name.className = 'wish-name';
  name.textContent = entry.guest_name;

  const status = document.createElement('span');
  status.className = `wish-status wish-status--${entry.attendance}`;
  status.textContent = ATTENDANCE_LABEL[entry.attendance] ?? entry.attendance;

  meta.appendChild(name);
  meta.appendChild(status);
  article.appendChild(meta);

  if (entry.message && entry.message.trim().length > 0) {
    const msg = document.createElement('p');
    msg.className = 'wish-message';
    msg.textContent = entry.message;
    article.appendChild(msg);
  }

  const subParts: string[] = [];
  if (entry.attendance !== 'tidak_hadir') {
    subParts.push(`${entry.guest_count} orang`);
    const evText = EVENT_LABEL[entry.event_choice];
    if (evText) subParts.push(evText);
  }
  const rel = formatRelativeId(entry.created_at);
  if (rel) subParts.push(rel);

  if (subParts.length > 0) {
    const time = document.createElement('span');
    time.className = 'wish-time';
    time.textContent = subParts.join(' · ');
    article.appendChild(time);
  }

  return article;
}

function initFormValidity(form: HTMLFormElement | null) {
  const formAnnouncer = document.createElement('div');
  formAnnouncer.setAttribute('aria-live', 'polite');
  formAnnouncer.className = 'sr-only';
  document.body.append(formAnnouncer);

  let announceTimer: number | undefined;
  let announcedField: HTMLElement | null = null;
  const flaggedInvalid = new WeakSet<Element>();
  const announcedInvalid = new WeakSet<Element>();
  const dirtyFallback = new WeakMap<Element, { hasInteracted: boolean; hasBlurred: boolean }>();
  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');

  const linkFieldError = (el: HTMLElement, shown: boolean) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const spokenText = (node: Node): string => {
    const copy = node.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return (copy.textContent || '').replace(/\s+/g, ' ').trim();
  };

  const announceFieldError = (
    el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  ) => {
    const errorId = el.dataset.error;
    const errorEl = errorId ? document.getElementById(errorId) : null;
    if (!errorEl) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    window.clearTimeout(announceTimer);
    formAnnouncer.textContent = '';
    announcedField = el;
    announceTimer = window.setTimeout(() => {
      formAnnouncer.textContent = label + spokenText(errorEl);
    }, 500);
  };

  const setFieldInvalidState = (
    el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
    invalid: boolean,
    announce = false,
  ) => {
    if (invalid) {
      if (!supportsUserInvalid) {
        el.classList.add('user-invalid-fallback');
        el.classList.remove('user-valid-fallback');
      }
      if (announce && !announcedInvalid.has(el)) {
        announceFieldError(el);
        announcedInvalid.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkFieldError(el, true);
      flaggedInvalid.add(el);
    } else if (flaggedInvalid.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      if (!supportsUserInvalid) {
        el.classList.remove('user-invalid-fallback');
        if (el.value.trim().length > 0) el.classList.add('user-valid-fallback');
      }
      el.setAttribute('aria-invalid', 'false');
      linkFieldError(el, false);
      flaggedInvalid.delete(el);
      announcedInvalid.delete(el);
      if (announcedField === el) {
        window.clearTimeout(announceTimer);
        formAnnouncer.textContent = '';
      }
    }
  };

  const syncAriaValidity = (target: EventTarget | null, announce = false) => {
    if (
      !(
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement
      ) ||
      !target.dataset.error
    ) {
      return;
    }
    if (supportsUserInvalid) {
      setFieldInvalidState(target, target.matches(':user-invalid'), announce);
    } else {
      const state = dirtyFallback.get(target);
      if (state?.hasInteracted && state?.hasBlurred) {
        setFieldInvalidState(target, !target.validity.valid, announce);
      }
    }
  };

  if (form) {
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-error]').forEach((el) => {
      el.setAttribute('aria-invalid', 'false');
    });

    form.addEventListener(
      'blur',
      (e) => {
        if (!supportsUserInvalid && e.target instanceof Element) {
          const st = dirtyFallback.get(e.target) || { hasInteracted: false, hasBlurred: false };
          st.hasBlurred = true;
          dirtyFallback.set(e.target, st);
        }
        syncAriaValidity(e.target, true);
      },
      true,
    );

    form.addEventListener('input', (e) => {
      if (!supportsUserInvalid && e.target instanceof Element) {
        const st = dirtyFallback.get(e.target) || { hasInteracted: false, hasBlurred: false };
        st.hasInteracted = true;
        dirtyFallback.set(e.target, st);
      }
      if (e.target instanceof Element && e.target.hasAttribute('aria-invalid')) {
        syncAriaValidity(e.target);
      }
    });

    form.addEventListener(
      'invalid',
      (e) => {
        if (e.target instanceof Element) {
          announcedInvalid.add(e.target);
          if (!supportsUserInvalid) {
            dirtyFallback.set(e.target, { hasInteracted: true, hasBlurred: true });
          }
          syncAriaValidity(e.target);
        }
      },
      true,
    );
  }

  return { setFieldInvalidState };
}

export function initRsvp(prefersReducedMotion: boolean): void {
  const form = document.getElementById('rsvp-form') as HTMLFormElement | null;
  const rsvpNameInput = document.getElementById('rsvp-name') as HTMLInputElement | null;
  const submitBtn = document.getElementById('rsvp-submit') as HTMLButtonElement | null;
  const submitLabel = submitBtn?.querySelector<HTMLElement>('.rsvp-submit-label');
  const feedbackEl = document.getElementById('rsvp-feedback');
  const attendingFields = document.getElementById('attending-fields');
  const messageInput = document.getElementById('rsvp-message') as HTMLTextAreaElement | null;
  const charCountEl = document.getElementById('rsvp-char-count');
  const wishesList = document.getElementById('wishes-list');
  const wishesFilterBar = document.getElementById('wishes-filter');
  const statGuests = document.getElementById('stat-guests');
  const statWishes = document.getElementById('stat-wishes');

  let allEntries: RsvpEntry[] = [];
  let activeFilter: WishFilter = 'all';
  let highlightEntryId: number | null = null;
  let lastSummaryGuests: number | null = null;
  let lastSummaryWishes: number | null = null;

  const { setFieldInvalidState } = initFormValidity(form);

  function setFeedback(text: string, kind: 'error' | 'success' | '') {
    if (!feedbackEl) return;
    feedbackEl.textContent = text;
    feedbackEl.classList.remove('is-error', 'is-success');
    if (kind === 'error') feedbackEl.classList.add('is-error');
    if (kind === 'success') feedbackEl.classList.add('is-success');
  }

  function syncCharCount() {
    if (!messageInput || !charCountEl) return;
    const len = messageInput.value.length;
    charCountEl.textContent = `${len} / 500`;
    charCountEl.classList.toggle('is-near-limit', len >= 440);
  }
  messageInput?.addEventListener('input', syncCharCount);
  syncCharCount();

  function syncAttendanceFields() {
    if (!form || !attendingFields) return;
    const checkedRadio = form.querySelector<HTMLInputElement>(
      'input[name="attendance"]:checked',
    );
    const isNotAttending = checkedRadio?.value === 'tidak_hadir';
    attendingFields.classList.toggle('is-collapsed', isNotAttending);
    attendingFields.setAttribute('aria-hidden', String(isNotAttending));
    (attendingFields as HTMLElement & { inert: boolean }).inert = isNotAttending;
    attendingFields
      .querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')
      .forEach((ctrl) => {
        ctrl.disabled = isNotAttending;
      });
  }

  form?.querySelectorAll('input[name="attendance"]').forEach((radio) => {
    radio.addEventListener('change', syncAttendanceFields);
  });
  syncAttendanceFields();

  function bumpStat(el: HTMLElement | null, value: number, prev: number | null) {
    if (!el) return;
    el.textContent = String(value);
    if (prev !== null && prev !== value && !prefersReducedMotion) {
      el.classList.add('is-bumped');
      window.setTimeout(() => el.classList.remove('is-bumped'), 260);
    }
  }

  function renderSummary(summary?: RsvpSummary) {
    if (!summary) return;
    const nextGuests = summary.attendingGuests ?? 0;
    const nextWishes = summary.wishesCount ?? 0;
    bumpStat(statGuests, nextGuests, lastSummaryGuests);
    bumpStat(statWishes, nextWishes, lastSummaryWishes);
    lastSummaryGuests = nextGuests;
    lastSummaryWishes = nextWishes;
  }

  let wishesFadeObserver: IntersectionObserver | null = null;
  const supportsScrollTimeline = CSS.supports('animation-timeline', 'scroll()');

  function syncWishesFadeSentinels() {
    if (!wishesList || supportsScrollTimeline || !('IntersectionObserver' in window)) return;
    wishesFadeObserver?.disconnect();

    const startSentinel = document.createElement('div');
    const endSentinel = document.createElement('div');
    for (const s of [startSentinel, endSentinel]) {
      s.setAttribute('aria-hidden', 'true');
      s.style.cssText = 'min-inline-size:1px;min-block-size:1px;flex:none;';
    }
    wishesList.prepend(startSentinel);
    wishesList.append(endSentinel);

    wishesFadeObserver = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          wishesList.classList.toggle(
            target === startSentinel ? 'more-start' : 'more-end',
            !isIntersecting,
          );
        }
      },
      { root: wishesList, threshold: 0 },
    );
    wishesFadeObserver.observe(startSentinel);
    wishesFadeObserver.observe(endSentinel);
  }

  function getFilteredEntries(): RsvpEntry[] {
    if (activeFilter === 'hadir') {
      return allEntries.filter((e) => e.attendance === 'hadir');
    }
    if (activeFilter === 'with_message') {
      return allEntries.filter((e) => e.message && e.message.trim().length > 0);
    }
    return allEntries;
  }

  function renderEntries() {
    if (!wishesList) return;
    wishesList.setAttribute('aria-busy', 'false');
    wishesList.replaceChildren();

    if (wishesFilterBar) {
      wishesFilterBar.hidden = allEntries.length === 0;
    }

    const filtered = getFilteredEntries();

    if (allEntries.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'wishes-empty';
      empty.textContent =
        'Jadilah yang pertama mengirimkan doa restu untuk Maria\u00A0&\u00A0Chris.';
      wishesList.appendChild(empty);
      wishesList.classList.remove('more-start', 'more-end');
      return;
    }

    if (filtered.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'wishes-empty';
      empty.textContent = 'Belum ada ucapan di kategori ini.';
      wishesList.appendChild(empty);
      wishesList.classList.remove('more-start', 'more-end');
      return;
    }

    for (const entry of filtered) {
      wishesList.appendChild(
        createWishArticle(entry, highlightEntryId !== null && entry.id === highlightEntryId),
      );
    }

    requestAnimationFrame(syncWishesFadeSentinels);
  }

  const filterTabs = wishesFilterBar
    ? Array.from(wishesFilterBar.querySelectorAll<HTMLButtonElement>('[data-wish-filter]'))
    : [];

  function activateFilterTab(tab: HTMLButtonElement, moveFocus = false) {
    const next = (tab.dataset.wishFilter as WishFilter) || 'all';
    if (activeFilter === next && !moveFocus) return;
    activeFilter = next;

    for (const btn of filterTabs) {
      const isMatch = btn === tab;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
      btn.tabIndex = isMatch ? 0 : -1;
    }
    if (moveFocus) {
      tab.focus();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    if (wishesList && tab.id) {
      wishesList.setAttribute('aria-labelledby', tab.id);
    }
    highlightEntryId = null;

    if (wishesList && 'startViewTransition' in document && !prefersReducedMotion) {
      wishesList.style.viewTransitionName = 'wishes-panel';
      const transition = (
        document as Document & {
          startViewTransition: (cb: () => void) => { finished: Promise<void> };
        }
      ).startViewTransition(() => {
        renderEntries();
      });
      transition.finished.finally(() => {
        wishesList.style.viewTransitionName = '';
      });
    } else {
      renderEntries();
    }
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => activateFilterTab(tab, false));
  });

  wishesFilterBar?.addEventListener('keydown', (ev) => {
    const currentIndex = filterTabs.findIndex((t) => t === document.activeElement);
    if (currentIndex < 0) return;
    let nextIndex = -1;
    if (ev.key === 'ArrowRight') nextIndex = (currentIndex + 1) % filterTabs.length;
    else if (ev.key === 'ArrowLeft')
      nextIndex = (currentIndex - 1 + filterTabs.length) % filterTabs.length;
    else if (ev.key === 'Home') nextIndex = 0;
    else if (ev.key === 'End') nextIndex = filterTabs.length - 1;
    if (nextIndex >= 0) {
      ev.preventDefault();
      activateFilterTab(filterTabs[nextIndex], true);
    }
  });

  function renderLoadError() {
    if (!wishesList) return;
    wishesList.setAttribute('aria-busy', 'false');
    wishesList.replaceChildren();

    const wrap = document.createElement('div');
    wrap.className = 'wishes-empty-wrap';

    const errMsg = document.createElement('p');
    errMsg.className = 'wishes-empty';
    errMsg.textContent =
      'Daftar ucapan belum dapat dimuat. Periksa koneksi Anda, lalu muat ulang.';

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'btn-outline-gold';
    const retrySpan = document.createElement('span');
    retrySpan.textContent = 'Muat Ulang';
    retryBtn.appendChild(retrySpan);
    retryBtn.addEventListener('click', () => {
      void loadRsvps();
    });

    wrap.appendChild(errMsg);
    wrap.appendChild(retryBtn);
    wishesList.appendChild(wrap);
  }

  async function loadRsvps() {
    if (!wishesList) return;
    wishesList.setAttribute('aria-busy', 'true');
    try {
      const res = await fetch('/api/rsvp', {
        headers: { Accept: 'application/json' },
        signal: createTimeoutSignal(10_000),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      renderSummary(data.summary);
      allEntries = Array.isArray(data.entries) ? data.entries : [];
      renderEntries();
    } catch {
      renderLoadError();
    }
  }

  void loadRsvps();

  form?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!form || !submitBtn) return;

    const fd = new FormData(form);
    const guest_name = String(fd.get('guest_name') ?? '').trim();
    const attendance = String(fd.get('attendance') ?? 'hadir');
    const guest_count = attendance === 'tidak_hadir' ? 0 : Number(fd.get('guest_count') ?? 2);
    const event_choice =
      attendance === 'tidak_hadir' ? 'none' : String(fd.get('event_choice') ?? 'keduanya');
    const message = String(fd.get('message') ?? '').trim();
    const website = String(fd.get('website') ?? '');

    if (!guest_name) {
      if (rsvpNameInput) {
        setFieldInvalidState(rsvpNameInput, true, false);
        rsvpNameInput.focus();
      }
      setFeedback('Mohon isi nama lengkap Anda terlebih dahulu.', 'error');
      return;
    }

    if (rsvpNameInput) {
      setFieldInvalidState(rsvpNameInput, false, false);
    }

    const summary: ConfirmSummaryItem[] = [
      { label: 'Nama', value: guest_name },
      {
        label: 'Kehadiran',
        value: ATTENDANCE_LABEL[attendance as RsvpEntry['attendance']] ?? attendance,
      },
    ];
    if (attendance !== 'tidak_hadir') {
      summary.push({ label: 'Jumlah Tamu', value: `${guest_count} orang` });
      summary.push({
        label: 'Acara',
        value: EVENT_LABEL[event_choice as RsvpEntry['event_choice']] || event_choice,
      });
    }
    if (message) {
      summary.push({ label: 'Ucapan', value: message });
    }

    const confirmed = await openConfirmDialog('rsvp-confirm-dialog', {
      title: 'Konfirmasi Data RSVP',
      description: 'Pastikan data kehadiran dan ucapan Anda sudah sesuai sebelum dikirim.',
      summary,
      confirmLabel: 'Ya, Kirim',
      cancelLabel: 'Periksa Lagi',
    });
    if (!confirmed) return;

    submitBtn.disabled = true;
    submitBtn.setAttribute('data-loading', 'true');
    submitBtn.setAttribute('aria-busy', 'true');
    const origText = submitLabel?.textContent || 'Kirim Konfirmasi & Ucapan';
    if (submitLabel) submitLabel.textContent = 'Mengirim...';
    setFeedback('', '');

    try {
      const res = await fetch('/api/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: createTimeoutSignal(10_000),
        body: JSON.stringify({
          guest_name,
          attendance,
          guest_count,
          event_choice,
          message,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(
          typeof data?.error === 'string'
            ? data.error
            : 'Gagal mengirim konfirmasi. Silakan coba lagi.',
          'error',
        );
        return;
      }

      const createdEntry = data?.entry as RsvpEntry | undefined;
      highlightEntryId = typeof createdEntry?.id === 'number' ? createdEntry.id : null;
      setFeedback('Terima kasih! Konfirmasi dan doa restu Anda telah tersimpan.', 'success');
      if (messageInput) {
        messageInput.value = '';
        syncCharCount();
      }
      if (createdEntry) {
        allEntries = [createdEntry, ...allEntries.filter((e) => e.id !== createdEntry.id)];
        renderSummary(data.summary);
        renderEntries();
      } else {
        await loadRsvps();
      }
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === 'TimeoutError';
      setFeedback(
        isTimeout
          ? 'Server terlalu lama merespons. Periksa koneksi Anda, lalu coba lagi.'
          : 'Koneksi terputus saat mengirim konfirmasi. Periksa koneksi internet Anda, lalu coba lagi.',
        'error',
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.removeAttribute('data-loading');
      submitBtn.removeAttribute('aria-busy');
      if (submitLabel) submitLabel.textContent = origText;
    }
  });
}
