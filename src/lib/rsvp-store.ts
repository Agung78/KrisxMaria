import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type AttendanceStatus = 'hadir' | 'tidak_hadir' | 'ragu';
export type EventChoice = 'sakramen' | 'resepsi' | 'keduanya' | 'none';

export interface RsvpEntry {
  id: number;
  guest_name: string;
  attendance: AttendanceStatus;
  guest_count: number;
  event_choice: EventChoice;
  message: string;
  created_at: string;
}

export interface RsvpSummary {
  totalResponses: number;
  attendingCount: number;
  attendingGuests: number;
  wishesCount: number;
}

export interface CreateRsvpInput {
  guest_name: string;
  attendance: AttendanceStatus;
  guest_count: number;
  event_choice: EventChoice;
  message: string;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super('Konfirmasi kehadiran belum tersedia karena database belum dikonfigurasi.');
    this.name = 'DatabaseNotConfiguredError';
  }
}

const DEV_STORE_PATH = resolve(process.cwd(), '.dev-rsvps.json');
let schemaReady = false;

function getDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL || import.meta.env.DATABASE_URL || undefined;
}

function computeSummary(entries: RsvpEntry[]): RsvpSummary {
  let attendingCount = 0;
  let attendingGuests = 0;
  let wishesCount = 0;

  for (const row of entries) {
    if (row.attendance === 'hadir') {
      attendingCount += 1;
      attendingGuests += Number(row.guest_count) || 0;
    }
    if (row.message && row.message.trim().length > 0) {
      wishesCount += 1;
    }
  }

  return {
    totalResponses: entries.length,
    attendingCount,
    attendingGuests,
    wishesCount,
  };
}

function readDevStore(): RsvpEntry[] {
  if (!existsSync(DEV_STORE_PATH)) return [];
  try {
    const raw = readFileSync(DEV_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RsvpEntry[]) : [];
  } catch {
    return [];
  }
}

function writeDevStore(entries: RsvpEntry[]): void {
  writeFileSync(DEV_STORE_PATH, JSON.stringify(entries, null, 2), 'utf-8');
}

async function ensureSchema(sql: NeonQueryFunction<false, false>) {
  if (schemaReady) return;
  await sql`
    CREATE TABLE IF NOT EXISTS rsvps (
      id SERIAL PRIMARY KEY,
      guest_name TEXT NOT NULL,
      attendance TEXT NOT NULL CHECK (attendance IN ('hadir', 'tidak_hadir', 'ragu')),
      guest_count INTEGER NOT NULL DEFAULT 1 CHECK (guest_count BETWEEN 0 AND 5),
      event_choice TEXT NOT NULL DEFAULT 'keduanya' CHECK (event_choice IN ('sakramen', 'resepsi', 'keduanya', 'none')),
      message TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  schemaReady = true;
}

export async function listRsvps(): Promise<{
  entries: RsvpEntry[];
  summary: RsvpSummary;
  storage: 'postgres' | 'local-dev';
}> {
  const url = getDatabaseUrl();
  if (!url) {
    if (import.meta.env.DEV) {
      const entries = readDevStore().sort(
        (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
      );
      return {
        entries: entries.slice(0, 200),
        summary: computeSummary(entries),
        storage: 'local-dev',
      };
    }
    throw new DatabaseNotConfiguredError();
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const rows = (await sql`
    SELECT id, guest_name, attendance, guest_count, event_choice, message, created_at
    FROM rsvps
    ORDER BY created_at DESC
    LIMIT 200
  `) as RsvpEntry[];

  const summaryRows = (await sql`
    SELECT
      COUNT(*)::int AS total_responses,
      COUNT(*) FILTER (WHERE attendance = 'hadir')::int AS attending_count,
      COALESCE(SUM(guest_count) FILTER (WHERE attendance = 'hadir'), 0)::int AS attending_guests,
      COUNT(*) FILTER (WHERE LENGTH(TRIM(message)) > 0)::int AS wishes_count
    FROM rsvps
  `) as Array<{
    total_responses: number;
    attending_count: number;
    attending_guests: number;
    wishes_count: number;
  }>;

  const s = summaryRows[0] ?? {
    total_responses: 0,
    attending_count: 0,
    attending_guests: 0,
    wishes_count: 0,
  };

  return {
    entries: rows.map((r) => ({
      ...r,
      created_at:
        typeof r.created_at === 'string'
          ? r.created_at
          : new Date(r.created_at).toISOString(),
    })),
    summary: {
      totalResponses: s.total_responses,
      attendingCount: s.attending_count,
      attendingGuests: s.attending_guests,
      wishesCount: s.wishes_count,
    },
    storage: 'postgres',
  };
}

export async function createRsvp(input: CreateRsvpInput): Promise<{
  entry: RsvpEntry;
  summary: RsvpSummary;
  storage: 'postgres' | 'local-dev';
}> {
  const url = getDatabaseUrl();
  if (!url) {
    if (import.meta.env.DEV) {
      const existing = readDevStore();
      const nextId =
        existing.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1;
      const entry: RsvpEntry = {
        id: nextId,
        guest_name: input.guest_name,
        attendance: input.attendance,
        guest_count: input.guest_count,
        event_choice: input.event_choice,
        message: input.message,
        created_at: new Date().toISOString(),
      };
      const updated = [entry, ...existing];
      writeDevStore(updated);
      return {
        entry,
        summary: computeSummary(updated),
        storage: 'local-dev',
      };
    }
    throw new DatabaseNotConfiguredError();
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const inserted = (await sql`
    INSERT INTO rsvps (guest_name, attendance, guest_count, event_choice, message)
    VALUES (${input.guest_name}, ${input.attendance}, ${input.guest_count}, ${input.event_choice}, ${input.message})
    RETURNING id, guest_name, attendance, guest_count, event_choice, message, created_at
  `) as RsvpEntry[];

  const row = inserted[0];
  const { summary } = await listRsvps();
  return {
    entry: {
      ...row,
      created_at:
        typeof row.created_at === 'string'
          ? row.created_at
          : new Date(row.created_at).toISOString(),
    },
    summary,
    storage: 'postgres',
  };
}
