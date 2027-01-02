import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { resolve } from 'node:path';
import {
  DatabaseNotConfiguredError,
  getDatabaseUrl,
  isDevMode,
  readDevStore,
  writeDevStore,
} from './db';

export { DatabaseNotConfiguredError };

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

interface StoredRsvpEntry extends RsvpEntry {
  ip_hash?: string;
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
  ip_hash?: string;
}

export class RateLimitExceededError extends Error {
  constructor() {
    super(
      'Terlalu banyak pengiriman dalam waktu singkat. Silakan coba lagi beberapa menit lagi.',
    );
    this.name = 'RateLimitExceededError';
  }
}

const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RSVP_NOT_CONFIGURED_MSG =
  'Konfirmasi kehadiran belum tersedia karena database belum dikonfigurasi.';

let schemaPromise: Promise<void> | null = null;

function getDevStorePath(): string {
  return process.env.DEV_RSVP_STORE_PATH || resolve(process.cwd(), '.dev-rsvps.json');
}

function toPublicEntry(row: StoredRsvpEntry): RsvpEntry {
  return {
    id: row.id,
    guest_name: row.guest_name,
    attendance: row.attendance,
    guest_count: row.guest_count,
    event_choice: row.event_choice,
    message: row.message,
    created_at:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date(row.created_at).toISOString(),
  };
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

async function ensureSchema(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (process.env.SKIP_SCHEMA_INIT === '1') return;
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS rsvps (
          id SERIAL PRIMARY KEY,
          guest_name TEXT NOT NULL,
          attendance TEXT NOT NULL CHECK (attendance IN ('hadir', 'tidak_hadir', 'ragu')),
          guest_count INTEGER NOT NULL DEFAULT 1 CHECK (guest_count BETWEEN 0 AND 5),
          event_choice TEXT NOT NULL DEFAULT 'keduanya' CHECK (event_choice IN ('sakramen', 'resepsi', 'keduanya', 'none')),
          message TEXT NOT NULL DEFAULT '',
          ip_hash TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        ALTER TABLE rsvps ADD COLUMN IF NOT EXISTS ip_hash TEXT NOT NULL DEFAULT ''
      `;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  await schemaPromise;
}

async function getRsvpSummary(sql: NeonQueryFunction<false, false>): Promise<RsvpSummary> {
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
    totalResponses: s.total_responses,
    attendingCount: s.attending_count,
    attendingGuests: s.attending_guests,
    wishesCount: s.wishes_count,
  };
}

export async function listRsvps(): Promise<{
  entries: RsvpEntry[];
  summary: RsvpSummary;
  storage: 'postgres' | 'local-dev';
}> {
  const url = getDatabaseUrl();
  if (!url) {
    if (isDevMode()) {
      const entries = readDevStore<StoredRsvpEntry>(getDevStorePath())
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
        .map(toPublicEntry);
      return {
        entries: entries.slice(0, 200),
        summary: computeSummary(entries),
        storage: 'local-dev',
      };
    }
    throw new DatabaseNotConfiguredError(RSVP_NOT_CONFIGURED_MSG);
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const [rows, summary] = await Promise.all([
    sql`
      SELECT id, guest_name, attendance, guest_count, event_choice, message, created_at
      FROM rsvps
      ORDER BY created_at DESC
      LIMIT 200
    `,
    getRsvpSummary(sql),
  ]);

  return {
    entries: (rows as StoredRsvpEntry[]).map(toPublicEntry),
    summary,
    storage: 'postgres',
  };
}

export async function createRsvp(input: CreateRsvpInput): Promise<{
  entry: RsvpEntry;
  summary: RsvpSummary;
  storage: 'postgres' | 'local-dev';
}> {
  const ipHash = input.ip_hash ?? '';
  const url = getDatabaseUrl();
  if (!url) {
    if (isDevMode()) {
      const storePath = getDevStorePath();
      const existing = readDevStore<StoredRsvpEntry>(storePath);
      if (ipHash) {
        const cutoff = Date.now() - RATE_LIMIT_WINDOW_MS;
        const recentCount = existing.filter(
          (item) => item.ip_hash === ipHash && Date.parse(item.created_at) > cutoff,
        ).length;
        if (recentCount >= RATE_LIMIT_MAX) {
          throw new RateLimitExceededError();
        }
      }
      const nextId =
        existing.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1;
      const storedEntry: StoredRsvpEntry = {
        id: nextId,
        guest_name: input.guest_name,
        attendance: input.attendance,
        guest_count: input.guest_count,
        event_choice: input.event_choice,
        message: input.message,
        created_at: new Date().toISOString(),
        ip_hash: ipHash,
      };
      const updated = [storedEntry, ...existing];
      writeDevStore(storePath, updated);
      const publicEntries = updated.map(toPublicEntry);
      return {
        entry: publicEntries[0],
        summary: computeSummary(publicEntries),
        storage: 'local-dev',
      };
    }
    throw new DatabaseNotConfiguredError(RSVP_NOT_CONFIGURED_MSG);
  }

  const sql = neon(url);
  await ensureSchema(sql);

  if (ipHash) {
    const rateRows = (await sql`
      SELECT COUNT(*)::int AS cnt
      FROM rsvps
      WHERE ip_hash = ${ipHash} AND created_at > NOW() - INTERVAL '10 minutes'
    `) as Array<{ cnt: number }>;
    if ((rateRows[0]?.cnt ?? 0) >= RATE_LIMIT_MAX) {
      throw new RateLimitExceededError();
    }
  }

  const inserted = (await sql`
    INSERT INTO rsvps (guest_name, attendance, guest_count, event_choice, message, ip_hash)
    VALUES (${input.guest_name}, ${input.attendance}, ${input.guest_count}, ${input.event_choice}, ${input.message}, ${ipHash})
    RETURNING id, guest_name, attendance, guest_count, event_choice, message, created_at
  `) as StoredRsvpEntry[];

  const summary = await getRsvpSummary(sql);
  return {
    entry: toPublicEntry(inserted[0]),
    summary,
    storage: 'postgres',
  };
}
