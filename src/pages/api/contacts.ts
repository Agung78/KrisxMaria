import type { APIRoute } from 'astro';
import {
  DatabaseNotConfiguredError,
  createContacts,
  deleteAllContacts,
  deleteContact,
  listContacts,
  updateContactSent,
  type CreateContactInput,
} from '../../lib/contact-store';

export const prerender = false;

const MAX_GUEST_NAME_LENGTH = 80;
const MAX_PHONE_LENGTH = 20;
const MAX_BULK_ITEMS = 200;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function normalizePhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return normalized.slice(0, MAX_PHONE_LENGTH);
}

function parsePositiveId(value: unknown): number | null {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

export const GET: APIRoute = async () => {
  try {
    const data = await listContacts();
    return json(data, 200);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return json({ error: err.message }, 503);
    }
    console.error('GET /api/contacts failed:', err);
    return json({ error: 'Gagal memuat daftar tamu saat ini.' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return json({ error: 'Format data tidak valid.' }, 400);
    }
    body = raw as Record<string, unknown>;
  } catch {
    return json({ error: 'Format JSON tidak valid.' }, 400);
  }

  let items: CreateContactInput[] = [];

  if (Array.isArray(body.guests)) {
    if (body.guests.length === 0) {
      return json({ error: 'Tidak ada nama tamu untuk ditambahkan.' }, 400);
    }
    if (body.guests.length > MAX_BULK_ITEMS) {
      return json({ error: `Maksimal ${MAX_BULK_ITEMS} tamu per sekali tambah.` }, 400);
    }
    for (const rawItem of body.guests) {
      if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) continue;
      const entry = rawItem as Record<string, unknown>;
      const name = typeof entry.guest_name === 'string' ? entry.guest_name.trim().slice(0, MAX_GUEST_NAME_LENGTH) : '';
      if (!name) continue;
      items.push({
        guest_name: name,
        phone: normalizePhone(entry.phone),
      });
    }
  } else {
    const guestName =
      typeof body.guest_name === 'string'
        ? body.guest_name.trim().slice(0, MAX_GUEST_NAME_LENGTH)
        : '';
    if (!guestName) {
      return json({ error: 'Mohon isi nama tamu (1–80 karakter).' }, 400);
    }
    items = [
      {
        guest_name: guestName,
        phone: normalizePhone(body.phone),
      },
    ];
  }

  if (items.length === 0) {
    return json({ error: 'Tidak ada nama tamu valid untuk disimpan.' }, 400);
  }

  try {
    const result = await createContacts(items);
    return json({ ok: true, ...result }, 201);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return json({ error: err.message }, 503);
    }
    console.error('POST /api/contacts failed:', err);
    return json({ error: 'Terjadi kendala saat menyimpan tamu. Silakan coba lagi.' }, 500);
  }
};

export const PATCH: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return json({ error: 'Format data tidak valid.' }, 400);
    }
    body = raw as Record<string, unknown>;
  } catch {
    return json({ error: 'Format JSON tidak valid.' }, 400);
  }

  const id = parsePositiveId(body.id);
  if (id === null) {
    return json({ error: 'ID tamu tidak valid.' }, 400);
  }
  if (typeof body.sent !== 'boolean') {
    return json({ error: 'Status pengiriman tidak valid.' }, 400);
  }

  try {
    const result = await updateContactSent(id, body.sent);
    if (!result.contact) {
      return json({ error: 'Tamu tidak ditemukan.' }, 404);
    }
    return json({ ok: true, ...result }, 200);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return json({ error: err.message }, 503);
    }
    console.error('PATCH /api/contacts failed:', err);
    return json({ error: 'Gagal memperbarui status pengiriman.' }, 500);
  }
};

export const DELETE: APIRoute = async ({ request, url }) => {
  const queryId = url.searchParams.get('id');
  let body: Record<string, unknown> | null = null;

  if (!queryId) {
    try {
      const raw = await request.json();
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        body = raw as Record<string, unknown>;
      }
    } catch {
      body = null;
    }
  }

  if (body?.all === true) {
    try {
      const result = await deleteAllContacts();
      return json({ ok: true, ...result }, 200);
    } catch (err) {
      if (err instanceof DatabaseNotConfiguredError) {
        return json({ error: err.message }, 503);
      }
      console.error('DELETE /api/contacts (all) failed:', err);
      return json({ error: 'Gagal menghapus semua daftar tamu.' }, 500);
    }
  }

  const id = parsePositiveId(queryId ?? body?.id);
  if (id === null) {
    return json({ error: 'ID tamu tidak valid.' }, 400);
  }

  try {
    const result = await deleteContact(id);
    if (!result.deleted) {
      return json({ error: 'Tamu tidak ditemukan.' }, 404);
    }
    return json({ ok: true, id, storage: result.storage }, 200);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return json({ error: err.message }, 503);
    }
    console.error('DELETE /api/contacts failed:', err);
    return json({ error: 'Gagal menghapus tamu.' }, 500);
  }
};
