import type { APIRoute } from 'astro';
import { createHash, timingSafeEqual } from 'node:crypto';
import { isDevMode, jsonResponse, parseJsonObject } from '../../lib/db';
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

export function normalizePhone(raw: unknown): string {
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

function requireContactsAuth(request: Request): Response | null {
  const configuredKey =
    process.env.CONTACTS_ADMIN_KEY || import.meta.env?.CONTACTS_ADMIN_KEY || '';
  if (!configuredKey) {
    if (isDevMode()) return null;
    return jsonResponse(
      {
        error:
          'Halaman daftar tamu belum dikonfigurasi (CONTACTS_ADMIN_KEY belum diatur).',
      },
      503,
    );
  }
  const providedKey = request.headers.get('x-admin-key') ?? '';
  const a = createHash('sha256').update(providedKey).digest();
  const b = createHash('sha256').update(configuredKey).digest();
  if (!timingSafeEqual(a, b)) {
    return jsonResponse({ error: 'Kunci akses tidak valid.' }, 401);
  }
  return null;
}

export const GET: APIRoute = async ({ request }) => {
  const authError = requireContactsAuth(request);
  if (authError) return authError;

  try {
    const data = await listContacts();
    return jsonResponse(data, 200);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return jsonResponse({ error: err.message }, 503);
    }
    console.error('GET /api/contacts failed:', err);
    return jsonResponse({ error: 'Gagal memuat daftar tamu saat ini.' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  const authError = requireContactsAuth(request);
  if (authError) return authError;

  const body = await parseJsonObject(request);
  if (!body) {
    return jsonResponse({ error: 'Format data JSON tidak valid.' }, 400);
  }

  let items: CreateContactInput[] = [];

  if (Array.isArray(body.guests)) {
    if (body.guests.length === 0) {
      return jsonResponse({ error: 'Tidak ada nama tamu untuk ditambahkan.' }, 400);
    }
    if (body.guests.length > MAX_BULK_ITEMS) {
      return jsonResponse(
        { error: `Maksimal ${MAX_BULK_ITEMS} tamu per sekali tambah.` },
        400,
      );
    }
    for (const rawItem of body.guests) {
      if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) continue;
      const entry = rawItem as Record<string, unknown>;
      const name =
        typeof entry.guest_name === 'string'
          ? entry.guest_name.trim().slice(0, MAX_GUEST_NAME_LENGTH)
          : '';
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
      return jsonResponse({ error: 'Mohon isi nama tamu (1–80 karakter).' }, 400);
    }
    items = [
      {
        guest_name: guestName,
        phone: normalizePhone(body.phone),
      },
    ];
  }

  if (items.length === 0) {
    return jsonResponse({ error: 'Tidak ada nama tamu valid untuk disimpan.' }, 400);
  }

  try {
    const result = await createContacts(items);
    return jsonResponse({ ok: true, ...result }, 201);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return jsonResponse({ error: err.message }, 503);
    }
    console.error('POST /api/contacts failed:', err);
    return jsonResponse(
      { error: 'Terjadi kendala saat menyimpan tamu. Silakan coba lagi.' },
      500,
    );
  }
};

export const PATCH: APIRoute = async ({ request }) => {
  const authError = requireContactsAuth(request);
  if (authError) return authError;

  const body = await parseJsonObject(request);
  if (!body) {
    return jsonResponse({ error: 'Format data JSON tidak valid.' }, 400);
  }

  const id = parsePositiveId(body.id);
  if (id === null) {
    return jsonResponse({ error: 'ID tamu tidak valid.' }, 400);
  }
  if (typeof body.sent !== 'boolean') {
    return jsonResponse({ error: 'Status pengiriman tidak valid.' }, 400);
  }

  try {
    const result = await updateContactSent(id, body.sent);
    if (!result.contact) {
      return jsonResponse({ error: 'Tamu tidak ditemukan.' }, 404);
    }
    return jsonResponse({ ok: true, ...result }, 200);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return jsonResponse({ error: err.message }, 503);
    }
    console.error('PATCH /api/contacts failed:', err);
    return jsonResponse({ error: 'Gagal memperbarui status pengiriman.' }, 500);
  }
};

export const DELETE: APIRoute = async ({ request, url }) => {
  const authError = requireContactsAuth(request);
  if (authError) return authError;

  const queryId = url.searchParams.get('id');
  const body = queryId ? null : await parseJsonObject(request);

  if (body?.all === true) {
    try {
      const result = await deleteAllContacts();
      return jsonResponse({ ok: true, ...result }, 200);
    } catch (err) {
      if (err instanceof DatabaseNotConfiguredError) {
        return jsonResponse({ error: err.message }, 503);
      }
      console.error('DELETE /api/contacts (all) failed:', err);
      return jsonResponse({ error: 'Gagal menghapus semua daftar tamu.' }, 500);
    }
  }

  const id = parsePositiveId(queryId ?? body?.id);
  if (id === null) {
    return jsonResponse({ error: 'ID tamu tidak valid.' }, 400);
  }

  try {
    const result = await deleteContact(id);
    if (!result.deleted) {
      return jsonResponse({ error: 'Tamu tidak ditemukan.' }, 404);
    }
    return jsonResponse({ ok: true, id, storage: result.storage }, 200);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return jsonResponse({ error: err.message }, 503);
    }
    console.error('DELETE /api/contacts failed:', err);
    return jsonResponse({ error: 'Gagal menghapus tamu.' }, 500);
  }
};
