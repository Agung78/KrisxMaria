import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface ContactEntry {
  id: number;
  guest_name: string;
  phone: string;
  sent: boolean;
  created_at: string;
}

export interface CreateContactInput {
  guest_name: string;
  phone: string;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super('Daftar tamu belum tersedia karena database belum dikonfigurasi.');
    this.name = 'DatabaseNotConfiguredError';
  }
}

const DEV_STORE_PATH = resolve(process.cwd(), '.dev-contacts.json');
let schemaReady = false;

function getDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL || import.meta.env.DATABASE_URL || undefined;
}

function normalizeRow(row: ContactEntry): ContactEntry {
  return {
    id: Number(row.id),
    guest_name: row.guest_name,
    phone: row.phone ?? '',
    sent: Boolean(row.sent),
    created_at:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date(row.created_at).toISOString(),
  };
}

function readDevStore(): ContactEntry[] {
  if (!existsSync(DEV_STORE_PATH)) return [];
  try {
    const raw = readFileSync(DEV_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ContactEntry[]) : [];
  } catch {
    return [];
  }
}

function writeDevStore(entries: ContactEntry[]): void {
  writeFileSync(DEV_STORE_PATH, JSON.stringify(entries, null, 2), 'utf-8');
}

async function ensureSchema(sql: NeonQueryFunction<false, false>) {
  if (schemaReady) return;
  await sql`
    CREATE TABLE IF NOT EXISTS contacts (
      id SERIAL PRIMARY KEY,
      guest_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      sent BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  schemaReady = true;
}

export async function listContacts(): Promise<{
  contacts: ContactEntry[];
  storage: 'postgres' | 'local-dev';
}> {
  const url = getDatabaseUrl();
  if (!url) {
    if (import.meta.env.DEV) {
      const contacts = readDevStore().sort((a, b) => {
        const diff = Date.parse(b.created_at) - Date.parse(a.created_at);
        return diff !== 0 ? diff : b.id - a.id;
      });
      return {
        contacts: contacts.slice(0, 1000),
        storage: 'local-dev',
      };
    }
    throw new DatabaseNotConfiguredError();
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const rows = (await sql`
    SELECT id, guest_name, phone, sent, created_at
    FROM contacts
    ORDER BY created_at DESC, id DESC
    LIMIT 1000
  `) as ContactEntry[];

  return {
    contacts: rows.map(normalizeRow),
    storage: 'postgres',
  };
}

export async function createContacts(items: CreateContactInput[]): Promise<{
  created: ContactEntry[];
  storage: 'postgres' | 'local-dev';
}> {
  const url = getDatabaseUrl();
  if (!url) {
    if (import.meta.env.DEV) {
      const existing = readDevStore();
      let nextId = existing.reduce((max, item) => Math.max(max, item.id || 0), 0);
      const now = Date.now();
      const created: ContactEntry[] = items.map((item, idx) => {
        nextId += 1;
        return {
          id: nextId,
          guest_name: item.guest_name,
          phone: item.phone,
          sent: false,
          created_at: new Date(now + idx).toISOString(),
        };
      });
      const ordered = [...created].reverse();
      writeDevStore([...ordered, ...existing]);
      return {
        created: ordered,
        storage: 'local-dev',
      };
    }
    throw new DatabaseNotConfiguredError();
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const created: ContactEntry[] = [];
  for (const item of items) {
    const inserted = (await sql`
      INSERT INTO contacts (guest_name, phone, sent)
      VALUES (${item.guest_name}, ${item.phone}, FALSE)
      RETURNING id, guest_name, phone, sent, created_at
    `) as ContactEntry[];
    if (inserted[0]) {
      created.push(normalizeRow(inserted[0]));
    }
  }

  return {
    created: created.reverse(),
    storage: 'postgres',
  };
}

export async function updateContactSent(
  id: number,
  sent: boolean,
): Promise<{
  contact: ContactEntry | null;
  storage: 'postgres' | 'local-dev';
}> {
  const url = getDatabaseUrl();
  if (!url) {
    if (import.meta.env.DEV) {
      const existing = readDevStore();
      const target = existing.find((item) => item.id === id);
      if (!target) {
        return { contact: null, storage: 'local-dev' };
      }
      target.sent = sent;
      writeDevStore(existing);
      return { contact: target, storage: 'local-dev' };
    }
    throw new DatabaseNotConfiguredError();
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const rows = (await sql`
    UPDATE contacts
    SET sent = ${sent}
    WHERE id = ${id}
    RETURNING id, guest_name, phone, sent, created_at
  `) as ContactEntry[];

  return {
    contact: rows[0] ? normalizeRow(rows[0]) : null,
    storage: 'postgres',
  };
}

export async function deleteContact(id: number): Promise<{
  deleted: boolean;
  storage: 'postgres' | 'local-dev';
}> {
  const url = getDatabaseUrl();
  if (!url) {
    if (import.meta.env.DEV) {
      const existing = readDevStore();
      const filtered = existing.filter((item) => item.id !== id);
      if (filtered.length === existing.length) {
        return { deleted: false, storage: 'local-dev' };
      }
      writeDevStore(filtered);
      return { deleted: true, storage: 'local-dev' };
    }
    throw new DatabaseNotConfiguredError();
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const rows = (await sql`
    DELETE FROM contacts
    WHERE id = ${id}
    RETURNING id
  `) as Array<{ id: number }>;

  return {
    deleted: rows.length > 0,
    storage: 'postgres',
  };
}

export async function deleteAllContacts(): Promise<{
  deletedCount: number;
  storage: 'postgres' | 'local-dev';
}> {
  const url = getDatabaseUrl();
  if (!url) {
    if (import.meta.env.DEV) {
      const existing = readDevStore();
      writeDevStore([]);
      return { deletedCount: existing.length, storage: 'local-dev' };
    }
    throw new DatabaseNotConfiguredError();
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const rows = (await sql`
    DELETE FROM contacts
    RETURNING id
  `) as Array<{ id: number }>;

  return {
    deletedCount: rows.length,
    storage: 'postgres',
  };
}
