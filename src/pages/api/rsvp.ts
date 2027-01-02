import type { APIRoute } from 'astro';
import { createHash } from 'node:crypto';
import { jsonResponse, parseJsonObject } from '../../lib/db';
import {
  DatabaseNotConfiguredError,
  RateLimitExceededError,
  createRsvp,
  listRsvps,
  type AttendanceStatus,
  type EventChoice,
} from '../../lib/rsvp-store';

export const prerender = false;

const ALLOWED_ATTENDANCE = new Set<AttendanceStatus>([
  'hadir',
  'tidak_hadir',
  'ragu',
]);
const ALLOWED_EVENTS = new Set<EventChoice>([
  'sakramen',
  'resepsi',
  'keduanya',
  'none',
]);

function getClientIpHash(request: Request): string {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    '';
  if (!ip) return '';
  return createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

export const GET: APIRoute = async () => {
  try {
    const data = await listRsvps();
    return jsonResponse(data, 200);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return jsonResponse({ error: err.message }, 503);
    }
    console.error('GET /api/rsvp failed:', err);
    return jsonResponse({ error: 'Gagal memuat daftar ucapan saat ini.' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  const body = await parseJsonObject(request);
  if (!body) {
    return jsonResponse({ error: 'Format data JSON tidak valid.' }, 400);
  }

  // Honeypot anti-spam trap: silently accept without storing
  const honeypot =
    typeof body.website === 'string' ? body.website.trim() : '';
  if (honeypot.length > 0) {
    return jsonResponse({ ok: true }, 201);
  }

  const guestName =
    typeof body.guest_name === 'string' ? body.guest_name.trim() : '';
  if (guestName.length < 1 || guestName.length > 120) {
    return jsonResponse(
      { error: 'Mohon isi nama lengkap Anda (1–120 karakter).' },
      400,
    );
  }

  const attendanceRaw =
    typeof body.attendance === 'string' ? body.attendance.trim() : '';
  if (!ALLOWED_ATTENDANCE.has(attendanceRaw as AttendanceStatus)) {
    return jsonResponse({ error: 'Mohon pilih status kehadiran.' }, 400);
  }
  const attendance = attendanceRaw as AttendanceStatus;

  let guestCount = 0;
  let eventChoice: EventChoice = 'none';

  if (attendance !== 'tidak_hadir') {
    const parsedCount = Number(body.guest_count);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 5) {
      return jsonResponse({ error: 'Jumlah tamu harus antara 1 dan 5.' }, 400);
    }
    guestCount = parsedCount;

    const eventRaw =
      typeof body.event_choice === 'string'
        ? body.event_choice.trim()
        : 'keduanya';
    if (!ALLOWED_EVENTS.has(eventRaw as EventChoice) || eventRaw === 'none') {
      return jsonResponse(
        { error: 'Mohon pilih acara yang akan dihadiri.' },
        400,
      );
    }
    eventChoice = eventRaw as EventChoice;
  }

  const message =
    typeof body.message === 'string' ? body.message.trim() : '';
  if (message.length > 500) {
    return jsonResponse({ error: 'Ucapan maksimal 500 karakter.' }, 400);
  }

  try {
    const result = await createRsvp({
      guest_name: guestName,
      attendance,
      guest_count: guestCount,
      event_choice: eventChoice,
      message,
      ip_hash: getClientIpHash(request),
    });
    return jsonResponse({ ok: true, ...result }, 201);
  } catch (err) {
    if (err instanceof RateLimitExceededError) {
      return jsonResponse({ error: err.message }, 429);
    }
    if (err instanceof DatabaseNotConfiguredError) {
      return jsonResponse({ error: err.message }, 503);
    }
    console.error('POST /api/rsvp failed:', err);
    return jsonResponse(
      { error: 'Terjadi kendala saat menyimpan konfirmasi. Silakan coba lagi.' },
      500,
    );
  }
};
