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

const CONTACTS_NOT_CONFIGURED_MSG =
  'Daftar tamu belum tersedia karena database belum dikonfigurasi.';

let schemaPromise: Promise<void> | null = null;

function getDevStorePath(): string {
  return (
    process.env.DEV_CONTACTS_STORE_PATH || resolve(process.cwd(), '.dev-contacts.json')
  );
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

async function ensureSchema(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (process.env.SKIP_SCHEMA_INIT === '1') return;
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS contacts (
          id SERIAL PRIMARY KEY,
          guest_name TEXT NOT NULL,
          phone TEXT NOT NULL DEFAULT '',
          sent BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  await schemaPromise;
}

export async function listContacts(): Promise<{
  contacts: ContactEntry[];
  storage: 'postgres' | 'local-dev';
}> {
  const url = getDatabaseUrl();
  if (!url) {
    if (isDevMode()) {
      const contacts = readDevStore<ContactEntry>(getDevStorePath()).sort((a, b) => {
        const diff = Date.parse(b.created_at) - Date.parse(a.created_at);
        return diff !== 0 ? diff : b.id - a.id;
      });
      return {
        contacts: contacts.slice(0, 1000),
        storage: 'local-dev',
      };
    }
    throw new DatabaseNotConfiguredError(CONTACTS_NOT_CONFIGURED_MSG);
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
    if (isDevMode()) {
      const storePath = getDevStorePath();
      const existing = readDevStore<ContactEntry>(storePath);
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
      writeDevStore(storePath, [...ordered, ...existing]);
      return {
        created: ordered,
        storage: 'local-dev',
      };
    }
    throw new DatabaseNotConfiguredError(CONTACTS_NOT_CONFIGURED_MSG);
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const names = items.map((i) => i.guest_name);
  const phones = items.map((i) => i.phone);
  const inserted = (await sql`
    INSERT INTO contacts (guest_name, phone, sent)
    SELECT name, phone, FALSE
    FROM unnest(${names}::text[], ${phones}::text[]) AS t(name, phone)
    RETURNING id, guest_name, phone, sent, created_at
  `) as ContactEntry[];

  return {
    created: inserted.map(normalizeRow).reverse(),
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
    if (isDevMode()) {
      const storePath = getDevStorePath();
      const existing = readDevStore<ContactEntry>(storePath);
      const target = existing.find((item) => item.id === id);
      if (!target) {
        return { contact: null, storage: 'local-dev' };
      }
      target.sent = sent;
      writeDevStore(storePath, existing);
      return { contact: target, storage: 'local-dev' };
    }
    throw new DatabaseNotConfiguredError(CONTACTS_NOT_CONFIGURED_MSG);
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
    if (isDevMode()) {
      const storePath = getDevStorePath();
      const existing = readDevStore<ContactEntry>(storePath);
      const filtered = existing.filter((item) => item.id !== id);
      if (filtered.length === existing.length) {
        return { deleted: false, storage: 'local-dev' };
      }
      writeDevStore(storePath, filtered);
      return { deleted: true, storage: 'local-dev' };
    }
    throw new DatabaseNotConfiguredError(CONTACTS_NOT_CONFIGURED_MSG);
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
    if (isDevMode()) {
      const storePath = getDevStorePath();
      const existing = readDevStore<ContactEntry>(storePath);
      writeDevStore(storePath, []);
      return { deletedCount: existing.length, storage: 'local-dev' };
    }
    throw new DatabaseNotConfiguredError(CONTACTS_NOT_CONFIGURED_MSG);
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
