import { copyText } from './clipboard';
import { openConfirmDialog } from './confirm-dialog';

const TEMPLATE_STORAGE_KEY = 'krisxmaria_wa_template_v1';
const ADMIN_KEY_STORAGE_KEY = 'krisxmaria_contacts_key_v1';
const MAX_GUEST_NAME_LENGTH = 80;
const API_URL = '/api/contacts';

const DEFAULT_WA_TEMPLATE = `Kepada Yth. {nama},

Dengan penuh sukacita, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri Sakramen Perkawinan & Resepsi Pernikahan Maria & Chris pada Senin, 8 Februari 2027 di Gianyar, Bali.

Buka undangan digital Anda di sini:
{link}

Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.

Terima kasih.
Maria & Chris`;

type FilterMode = 'all' | 'pending' | 'sent';
type StorageMode = 'postgres' | 'local-dev';

interface GuestContact {
  id: number;
  guest_name: string;
  phone: string;
  sent: boolean;
  created_at: string;
}

interface CardCallbacks {
  getTemplate: () => string;
  onToggleSent: (id: number) => void;
  onMarkSent: (id: number, keepalive?: boolean) => void;
  onDelete: (id: number) => void;
  onToast: (message: string) => void;
}

function sanitizeName(raw: string): string {
  return raw.trim().slice(0, MAX_GUEST_NAME_LENGTH);
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

function buildInviteUrl(name: string): string {
  const url = new URL('/', window.location.origin);
  url.searchParams.set('to', name);
  return url.toString();
}

function renderMessage(template: string, name: string, link: string): string {
  return template.replaceAll('{nama}', name).replaceAll('{link}', link);
}

function buildWhatsAppUrl(phone: string, message: string): string {
  const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
  const url = new URL(base);
  url.searchParams.set('text', message);
  return url.toString();
}

function loadTemplate(): string {
  try {
    const saved = window.localStorage.getItem(TEMPLATE_STORAGE_KEY);
    if (saved && saved.trim().length > 0) return saved;
  } catch {
    // Fallback to default
  }
  return DEFAULT_WA_TEMPLATE;
}

function saveTemplate(template: string): void {
  try {
    window.localStorage.setItem(TEMPLATE_STORAGE_KEY, template);
  } catch {
    // Ignore storage errors
  }
}

function loadAdminKey(): string {
  try {
    return window.sessionStorage.getItem(ADMIN_KEY_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveAdminKey(key: string): void {
  try {
    if (key) {
      window.sessionStorage.setItem(ADMIN_KEY_STORAGE_KEY, key);
    } else {
      window.sessionStorage.removeItem(ADMIN_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function extractError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (data && typeof data.error === 'string' && data.error.trim().length > 0) {
      return data.error;
    }
  } catch {
    // Ignore parse error
  }
  return fallback;
}

function createActionButton(
  label: string,
  className: string,
  onClick: () => void,
): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  const span = document.createElement('span');
  span.textContent = label;
  btn.appendChild(span);
  btn.addEventListener('click', onClick);
  return btn;
}

function createContactsApi(getKey: () => string, onUnauthorized: (msg: string) => void) {
  function headers(withJson = false): Record<string, string> {
    const h: Record<string, string> = {};
    if (withJson) h['Content-Type'] = 'application/json';
    const key = getKey();
    if (key) h['X-Admin-Key'] = key;
    return h;
  }

  async function request(url: string, init: RequestInit): Promise<Response | null> {
    const res = await fetch(url, init);
    if (res.status === 401) {
      const msg = await extractError(res, 'Kunci akses tidak valid.');
      onUnauthorized(msg);
      return null;
    }
    return res;
  }

  return {
    list: () =>
      request(API_URL, {
        cache: 'no-store',
        headers: headers(false),
      }),
    create: (payload: Record<string, unknown>) =>
      request(API_URL, {
        method: 'POST',
        headers: headers(true),
        body: JSON.stringify(payload),
      }),
    updateSent: (id: number, sent: boolean, keepalive = false) =>
      request(API_URL, {
        method: 'PATCH',
        headers: headers(true),
        body: JSON.stringify({ id, sent }),
        keepalive,
      }),
    remove: (id: number) =>
      request(`${API_URL}?id=${encodeURIComponent(String(id))}`, {
        method: 'DELETE',
        headers: headers(false),
      }),
    removeAll: () =>
      request(API_URL, {
        method: 'DELETE',
        headers: headers(true),
        body: JSON.stringify({ all: true }),
      }),
  };
}

function createContactCard(contact: GuestContact, cb: CardCallbacks): HTMLLIElement {
  const inviteUrl = buildInviteUrl(contact.guest_name);

  const card = document.createElement('li');
  card.className = contact.sent ? 'guest-card is-sent' : 'guest-card';

  const topRow = document.createElement('div');
  topRow.className = 'guest-card-top';

  const meta = document.createElement('div');
  meta.className = 'guest-meta';

  const nameEl = document.createElement('p');
  nameEl.className = 'guest-name';
  nameEl.textContent = contact.guest_name;
  meta.appendChild(nameEl);

  if (contact.phone) {
    const phoneEl = document.createElement('p');
    phoneEl.className = 'guest-phone';
    phoneEl.textContent = `+${contact.phone}`;
    meta.appendChild(phoneEl);
  }

  const statusBtn = document.createElement('button');
  statusBtn.type = 'button';
  statusBtn.className = contact.sent ? 'status-badge is-sent' : 'status-badge';
  statusBtn.textContent = contact.sent ? 'Terkirim' : 'Belum Dikirim';
  statusBtn.title = 'Klik untuk ubah status pengiriman';
  statusBtn.addEventListener('click', () => cb.onToggleSent(contact.id));

  topRow.appendChild(meta);
  topRow.appendChild(statusBtn);

  const urlBox = document.createElement('div');
  urlBox.className = 'guest-url';
  urlBox.textContent = inviteUrl;

  const actions = document.createElement('div');
  actions.className = 'guest-actions';

  actions.appendChild(
    createActionButton('Salin Link', 'btn-outline-gold guest-action-btn', async () => {
      const ok = await copyText(inviteUrl);
      cb.onToast(ok ? `Link disalin: ${contact.guest_name}` : 'Gagal menyalin link.');
    }),
  );

  actions.appendChild(
    createActionButton('Salin Pesan', 'btn-outline-gold guest-action-btn', async () => {
      const msg = renderMessage(cb.getTemplate(), contact.guest_name, inviteUrl);
      const ok = await copyText(msg);
      if (ok) {
        cb.onToast(`Pesan WA disalin: ${contact.guest_name}`);
        cb.onMarkSent(contact.id);
      } else {
        cb.onToast('Gagal menyalin pesan.');
      }
    }),
  );

  const waLink = document.createElement('a');
  waLink.className = 'btn-gold guest-action-btn';
  waLink.href = buildWhatsAppUrl(
    contact.phone,
    renderMessage(cb.getTemplate(), contact.guest_name, inviteUrl),
  );
  waLink.target = '_blank';
  waLink.rel = 'noopener noreferrer';
  const waSpan = document.createElement('span');
  waSpan.textContent = 'Kirim WA';
  waLink.appendChild(waSpan);
  waLink.addEventListener('click', () => {
    // Refresh href with latest template synchronously; defer state re-render
    // so the anchor is not detached during its own click event.
    waLink.href = buildWhatsAppUrl(
      contact.phone,
      renderMessage(cb.getTemplate(), contact.guest_name, inviteUrl),
    );
    window.setTimeout(() => cb.onMarkSent(contact.id, true), 0);
  });
  actions.appendChild(waLink);

  const previewLink = document.createElement('a');
  previewLink.className = 'btn-outline-gold guest-action-btn';
  previewLink.href = inviteUrl;
  previewLink.target = '_blank';
  previewLink.rel = 'noopener noreferrer';
  const previewSpan = document.createElement('span');
  previewSpan.textContent = 'Pratinjau';
  previewLink.appendChild(previewSpan);
  actions.appendChild(previewLink);

  actions.appendChild(
    createActionButton('Hapus', 'btn-ghost-danger guest-action-btn', () =>
      cb.onDelete(contact.id),
    ),
  );

  card.appendChild(topRow);
  card.appendChild(urlBox);
  card.appendChild(actions);
  return card;
}

export function initContactManager(): void {
  const authPanel = document.getElementById('contact-auth-panel');
  const authForm = document.getElementById('contact-auth-form') as HTMLFormElement | null;
  const authKeyInput = document.getElementById('contact-admin-key') as HTMLInputElement | null;
  const authErrorEl = document.getElementById('contact-auth-error');
  const workspaceEl = document.getElementById('contact-workspace');
  const lockBtn = document.getElementById('lock-contacts-btn') as HTMLButtonElement | null;

  const form = document.getElementById('add-guest-form') as HTMLFormElement | null;
  const nameInput = document.getElementById('guest-name-input') as HTMLInputElement | null;
  const phoneInput = document.getElementById('guest-phone-input') as HTMLInputElement | null;
  const submitBtn = form?.querySelector('button[type="submit"]') as HTMLButtonElement | null;
  const bulkInput = document.getElementById('bulk-names-input') as HTMLTextAreaElement | null;
  const bulkAddBtn = document.getElementById('bulk-add-btn') as HTMLButtonElement | null;
  const templateInput = document.getElementById('wa-template-input') as HTMLTextAreaElement | null;
  const resetTemplateBtn = document.getElementById('reset-template-btn') as HTMLButtonElement | null;
  const searchInput = document.getElementById('guest-search-input') as HTMLInputElement | null;
  const filterButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-filter]'));
  const statTotal = document.getElementById('stat-total');
  const statSent = document.getElementById('stat-sent');
  const statPending = document.getElementById('stat-pending');
  const syncStatusEl = document.getElementById('sync-status');
  const refreshBtn = document.getElementById('refresh-contacts-btn') as HTMLButtonElement | null;
  const copyAllLinksBtn = document.getElementById('copy-all-links-btn') as HTMLButtonElement | null;
  const clearAllBtn = document.getElementById('clear-all-btn') as HTMLButtonElement | null;
  const listEl = document.getElementById('guest-list');
  const emptyEl = document.getElementById('guest-empty');
  const toastEl = document.getElementById('contact-toast');

  if (!form || !nameInput || !listEl || !emptyEl) return;

  let contacts: GuestContact[] = [];
  let currentTemplate = loadTemplate();
  let adminKey = loadAdminKey();
  let activeFilter: FilterMode = 'all';
  let searchQuery = '';
  let toastTimer: number | null = null;
  let submitting = false;
  let loading = true;
  let loadError: string | null = null;

  if (templateInput) {
    templateInput.value = currentTemplate;
  }

  function showAuthGate(errorMessage?: string): void {
    if (workspaceEl) workspaceEl.hidden = true;
    if (authPanel) authPanel.hidden = false;
    if (lockBtn) lockBtn.hidden = true;
    if (authErrorEl) {
      authErrorEl.textContent = errorMessage ?? '';
      authErrorEl.hidden = !errorMessage;
    }
    authKeyInput?.focus();
  }

  function showWorkspace(): void {
    if (authPanel) authPanel.hidden = true;
    if (workspaceEl) workspaceEl.hidden = false;
    if (authErrorEl) {
      authErrorEl.textContent = '';
      authErrorEl.hidden = true;
    }
    if (lockBtn) lockBtn.hidden = adminKey.length === 0;
  }

  const api = createContactsApi(
    () => adminKey,
    (msg) => {
      adminKey = '';
      saveAdminKey('');
      showAuthGate(msg);
    },
  );

  function showToast(message: string): void {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
      toastTimer = null;
    }, 2600);
  }

  function setSyncStatus(state: 'loading' | 'error' | StorageMode, customText?: string): void {
    if (!syncStatusEl) return;
    syncStatusEl.classList.remove('is-synced', 'is-local', 'is-error');
    if (state === 'postgres') {
      syncStatusEl.classList.add('is-synced');
      syncStatusEl.textContent = customText ?? 'Tersinkron (Database)';
    } else if (state === 'local-dev') {
      syncStatusEl.classList.add('is-local');
      syncStatusEl.textContent = customText ?? 'Mode Lokal (Dev)';
    } else if (state === 'error') {
      syncStatusEl.classList.add('is-error');
      syncStatusEl.textContent = customText ?? 'Gagal Sinkron';
    } else {
      syncStatusEl.textContent = customText ?? 'Memuat...';
    }
  }

  function updateStats(): void {
    const total = contacts.length;
    const sent = contacts.filter((c) => c.sent).length;
    const pending = total - sent;

    if (statTotal) statTotal.textContent = String(total);
    if (statSent) statSent.textContent = String(sent);
    if (statPending) statPending.textContent = String(pending);

    if (copyAllLinksBtn) copyAllLinksBtn.disabled = total === 0;
    if (clearAllBtn) clearAllBtn.disabled = total === 0;
  }

  function getFilteredContacts(): GuestContact[] {
    const q = searchQuery.trim().toLowerCase();
    return contacts.filter((contact) => {
      if (activeFilter === 'pending' && contact.sent) return false;
      if (activeFilter === 'sent' && !contact.sent) return false;
      if (!q) return true;
      return (
        contact.guest_name.toLowerCase().includes(q) ||
        (contact.phone ? contact.phone.includes(q) : false)
      );
    });
  }

  const cardCallbacks: CardCallbacks = {
    getTemplate: () => currentTemplate,
    onToggleSent: (id) => void toggleSent(id),
    onMarkSent: (id, keepalive) => void markAsSent(id, keepalive),
    onDelete: (id) => void removeContact(id),
    onToast: showToast,
  };

  function render(): void {
    if (!listEl || !emptyEl) return;
    updateStats();
    listEl.replaceChildren();

    if (loading) {
      emptyEl.hidden = false;
      emptyEl.textContent = 'Memuat daftar tamu...';
      return;
    }

    if (loadError) {
      emptyEl.hidden = false;
      emptyEl.textContent = loadError;
      return;
    }

    const visible = getFilteredContacts();

    if (visible.length === 0) {
      emptyEl.hidden = false;
      emptyEl.textContent =
        contacts.length === 0
          ? 'Belum ada tamu. Tambahkan nama tamu di atas untuk membuat tautan.'
          : 'Tidak ada tamu yang cocok dengan filter atau pencarian.';
      return;
    }

    emptyEl.hidden = true;
    for (const contact of visible) {
      listEl.appendChild(createContactCard(contact, cardCallbacks));
    }
  }

  async function loadFromServer(showFeedback = false): Promise<void> {
    loading = true;
    loadError = null;
    setSyncStatus('loading');
    if (refreshBtn) refreshBtn.disabled = true;
    render();

    try {
      const res = await api.list();
      if (!res) return;
      if (!res.ok) {
        const msg = await extractError(res, 'Gagal memuat daftar tamu dari server.');
        loadError = msg;
        setSyncStatus('error');
        showToast(msg);
        return;
      }
      const data = (await res.json()) as {
        contacts?: GuestContact[];
        storage?: StorageMode;
      };
      showWorkspace();
      contacts = Array.isArray(data.contacts) ? data.contacts : [];
      setSyncStatus(data.storage === 'local-dev' ? 'local-dev' : 'postgres');
      if (showFeedback) {
        showToast('Daftar tamu diperbarui.');
      }
    } catch {
      loadError = 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.';
      setSyncStatus('error');
      showToast(loadError);
    } finally {
      loading = false;
      if (refreshBtn) refreshBtn.disabled = false;
      render();
    }
  }

  async function markAsSent(id: number, keepalive = false): Promise<void> {
    const target = contacts.find((c) => c.id === id);
    if (!target || target.sent) return;
    target.sent = true;
    render();

    try {
      const res = await api.updateSent(id, true, keepalive);
      if (!res) return;
      if (!res.ok) {
        target.sent = false;
        render();
        showToast(await extractError(res, 'Gagal memperbarui status pengiriman.'));
      }
    } catch {
      target.sent = false;
      render();
      showToast('Gagal menyimpan status ke database.');
    }
  }

  async function toggleSent(id: number): Promise<void> {
    const target = contacts.find((c) => c.id === id);
    if (!target) return;
    const prev = target.sent;
    const next = !prev;
    target.sent = next;
    render();

    try {
      const res = await api.updateSent(id, next);
      if (!res) return;
      if (!res.ok) {
        target.sent = prev;
        render();
        showToast(await extractError(res, 'Gagal memperbarui status pengiriman.'));
        return;
      }
      showToast(next ? 'Ditandai terkirim.' : 'Ditandai belum dikirim.');
    } catch {
      target.sent = prev;
      render();
      showToast('Gagal menyimpan status ke database.');
    }
  }

  async function removeContact(id: number): Promise<void> {
    const removed = contacts.find((c) => c.id === id);
    if (!removed) return;

    const confirmed = await openConfirmDialog('contact-confirm-dialog', {
      title: 'Hapus Tamu?',
      description: 'Tamu ini akan dihapus permanen dari database.',
      summary: [{ label: 'Nama Tamu', value: removed.guest_name }],
      confirmLabel: 'Ya, Hapus',
      cancelLabel: 'Batal',
      danger: true,
    });
    if (!confirmed) return;

    try {
      const res = await api.remove(id);
      if (!res) return;
      if (!res.ok) {
        showToast(await extractError(res, 'Gagal menghapus tamu.'));
        return;
      }
      contacts = contacts.filter((c) => c.id !== id);
      render();
      showToast(`Dihapus: ${removed.guest_name}`);
    } catch {
      showToast('Gagal menghubungi server untuk menghapus tamu.');
    }
  }

  authForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const key = authKeyInput?.value.trim() ?? '';
    if (!key) return;
    adminKey = key;
    saveAdminKey(key);
    await loadFromServer(false);
  });

  lockBtn?.addEventListener('click', () => {
    adminKey = '';
    saveAdminKey('');
    contacts = [];
    if (authKeyInput) authKeyInput.value = '';
    render();
    showAuthGate();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;

    const guestName = sanitizeName(nameInput.value);
    if (!guestName) {
      showToast('Masukkan nama tamu terlebih dahulu.');
      nameInput.focus();
      return;
    }

    const phone = normalizePhone(phoneInput?.value ?? '');
    const confirmed = await openConfirmDialog('contact-confirm-dialog', {
      title: 'Tambah Tamu Baru?',
      description: 'Tamu ini akan disimpan ke database dan dibuatkan tautan undangan.',
      summary: [
        { label: 'Nama Tamu', value: guestName },
        { label: 'WhatsApp', value: phone ? `+${phone}` : 'Tidak diisi' },
      ],
      confirmLabel: 'Ya, Simpan',
      cancelLabel: 'Batal',
    });
    if (!confirmed) return;

    submitting = true;
    if (submitBtn) submitBtn.disabled = true;

    try {
      const res = await api.create({ guest_name: guestName, phone });
      if (!res) return;
      if (!res.ok) {
        showToast(await extractError(res, 'Gagal menambahkan tamu.'));
        return;
      }
      const data = (await res.json()) as {
        created?: GuestContact[];
        storage?: StorageMode;
      };
      if (Array.isArray(data.created) && data.created.length > 0) {
        contacts = [...data.created, ...contacts];
      }
      if (data.storage) {
        setSyncStatus(data.storage);
      }
      loadError = null;
      nameInput.value = '';
      if (phoneInput) phoneInput.value = '';
      render();
      showToast(`Tersimpan: ${guestName}`);
      nameInput.focus();
    } catch {
      showToast('Gagal menghubungi server saat menyimpan tamu.');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      submitting = false;
    }
  });

  if (bulkAddBtn && bulkInput) {
    bulkAddBtn.addEventListener('click', async () => {
      const guests = bulkInput.value
        .split(/\r?\n/)
        .map((line) => sanitizeName(line))
        .filter((name) => name.length > 0)
        .map((guest_name) => ({ guest_name, phone: '' }));

      if (guests.length === 0) {
        showToast('Tidak ada nama yang dapat ditambahkan.');
        return;
      }

      const preview =
        guests.length > 5
          ? `${guests
              .slice(0, 5)
              .map((g) => g.guest_name)
              .join(', ')} (+${guests.length - 5} lainnya)`
          : guests.map((g) => g.guest_name).join(', ');

      const confirmed = await openConfirmDialog('contact-confirm-dialog', {
        title: `Tambahkan ${guests.length} Tamu?`,
        description: 'Semua nama berikut akan disimpan ke database.',
        summary: [
          { label: 'Jumlah', value: `${guests.length} tamu` },
          { label: 'Daftar Nama', value: preview },
        ],
        confirmLabel: 'Ya, Tambahkan',
        cancelLabel: 'Batal',
      });
      if (!confirmed) return;

      bulkAddBtn.disabled = true;
      try {
        const res = await api.create({ guests });
        if (!res) return;
        if (!res.ok) {
          showToast(await extractError(res, 'Gagal menambahkan daftar tamu.'));
          return;
        }
        const data = (await res.json()) as {
          created?: GuestContact[];
          storage?: StorageMode;
        };
        const created = Array.isArray(data.created) ? data.created : [];
        contacts = [...created, ...contacts];
        if (data.storage) {
          setSyncStatus(data.storage);
        }
        loadError = null;
        bulkInput.value = '';
        render();
        showToast(`${created.length} tamu tersimpan ke database.`);
      } catch {
        showToast('Gagal menghubungi server saat menyimpan tamu.');
      } finally {
        bulkAddBtn.disabled = false;
      }
    });
  }

  if (templateInput) {
    templateInput.addEventListener('input', () => {
      currentTemplate = templateInput.value;
      saveTemplate(currentTemplate);
    });
  }

  if (resetTemplateBtn && templateInput) {
    resetTemplateBtn.addEventListener('click', async () => {
      const confirmed = await openConfirmDialog('contact-confirm-dialog', {
        title: 'Reset Template WhatsApp?',
        description: 'Template pesan saat ini akan dikembalikan ke teks bawaan.',
        confirmLabel: 'Ya, Reset',
        cancelLabel: 'Batal',
        danger: true,
      });
      if (!confirmed) return;

      currentTemplate = DEFAULT_WA_TEMPLATE;
      templateInput.value = DEFAULT_WA_TEMPLATE;
      saveTemplate(DEFAULT_WA_TEMPLATE);
      showToast('Template pesan dikembalikan ke awal.');
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      render();
    });
  }

  for (const btn of filterButtons) {
    btn.addEventListener('click', () => {
      const next = btn.dataset.filter;
      if (next !== 'all' && next !== 'pending' && next !== 'sent') return;
      activeFilter = next;
      for (const item of filterButtons) {
        const isActive = item.dataset.filter === activeFilter;
        item.classList.toggle('is-active', isActive);
        item.setAttribute('aria-pressed', String(isActive));
      }
      render();
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      void loadFromServer(true);
    });
  }

  if (copyAllLinksBtn) {
    copyAllLinksBtn.addEventListener('click', async () => {
      const source = getFilteredContacts();
      const target = source.length > 0 ? source : contacts;
      if (target.length === 0) return;
      const lines = target.map((c) => `${c.guest_name}: ${buildInviteUrl(c.guest_name)}`);
      const ok = await copyText(lines.join('\n'));
      showToast(ok ? `${target.length} link disalin.` : 'Gagal menyalin semua link.');
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', async () => {
      if (contacts.length === 0) return;
      const confirmed = await openConfirmDialog('contact-confirm-dialog', {
        title: 'Hapus Semua Daftar Tamu?',
        description:
          'Semua data tamu di database akan dihapus permanen dan tidak dapat dibatalkan.',
        summary: [{ label: 'Total Tamu', value: `${contacts.length} tamu` }],
        confirmLabel: 'Ya, Hapus Semua',
        cancelLabel: 'Batal',
        danger: true,
      });
      if (!confirmed) return;

      clearAllBtn.disabled = true;
      try {
        const res = await api.removeAll();
        if (!res) return;
        if (!res.ok) {
          showToast(await extractError(res, 'Gagal menghapus semua daftar tamu.'));
          return;
        }
        contacts = [];
        render();
        showToast('Semua daftar tamu dihapus.');
      } catch {
        showToast('Gagal menghubungi server untuk menghapus daftar tamu.');
      } finally {
        updateStats();
      }
    });
  }

  void loadFromServer();
}
