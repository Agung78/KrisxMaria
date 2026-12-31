import type { APIRoute } from 'astro';
import {
  DatabaseNotConfiguredError,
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

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export const GET: APIRoute = async () => {
  try {
    const data = await listRsvps();
    return json(data, 200);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return json({ error: err.message }, 503);
    }
    console.error('GET /api/rsvp failed:', err);
    return json({ error: 'Gagal memuat daftar ucapan saat ini.' }, 500);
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

  // Honeypot anti-spam trap: silently accept without storing
  const honeypot =
    typeof body.website === 'string' ? body.website.trim() : '';
  if (honeypot.length > 0) {
    return json({ ok: true }, 201);
  }

  const guestName =
    typeof body.guest_name === 'string' ? body.guest_name.trim() : '';
  if (guestName.length < 1 || guestName.length > 120) {
    return json(
      { error: 'Mohon isi nama lengkap Anda (1–120 karakter).' },
      400,
    );
  }

  const attendanceRaw =
    typeof body.attendance === 'string' ? body.attendance.trim() : '';
  if (!ALLOWED_ATTENDANCE.has(attendanceRaw as AttendanceStatus)) {
    return json({ error: 'Mohon pilih status kehadiran.' }, 400);
  }
  const attendance = attendanceRaw as AttendanceStatus;

  let guestCount = 0;
  let eventChoice: EventChoice = 'none';

  if (attendance !== 'tidak_hadir') {
    const parsedCount = Number(body.guest_count);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 5) {
      return json({ error: 'Jumlah tamu harus antara 1 dan 5.' }, 400);
    }
    guestCount = parsedCount;

    const eventRaw =
      typeof body.event_choice === 'string'
        ? body.event_choice.trim()
        : 'keduanya';
    if (!ALLOWED_EVENTS.has(eventRaw as EventChoice) || eventRaw === 'none') {
      return json({ error: 'Mohon pilih acara yang akan dihadiri.' }, 400);
    }
    eventChoice = eventRaw as EventChoice;
  }

  const message =
    typeof body.message === 'string' ? body.message.trim() : '';
  if (message.length > 500) {
    return json({ error: 'Ucapan maksimal 500 karakter.' }, 400);
  }

  try {
    const result = await createRsvp({
      guest_name: guestName,
      attendance,
      guest_count: guestCount,
      event_choice: eventChoice,
      message,
    });
    return json({ ok: true, ...result }, 201);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return json({ error: err.message }, 503);
    }
    console.error('POST /api/rsvp failed:', err);
    return json(
      { error: 'Terjadi kendala saat menyimpan konfirmasi. Silakan coba lagi.' },
      500,
    );
  }
};
