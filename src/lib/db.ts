import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export class DatabaseNotConfiguredError extends Error {
  constructor(message = 'Database belum dikonfigurasi.') {
    super(message);
    this.name = 'DatabaseNotConfiguredError';
  }
}

export function getDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL || import.meta.env?.DATABASE_URL || undefined;
}

export function isDevMode(): boolean {
  if (typeof import.meta.env?.DEV === 'boolean') {
    return import.meta.env.DEV;
  }
  return process.env.NODE_ENV !== 'production';
}

export function readDevStore<T>(filePath: string): T[] {
  if (!existsSync(filePath)) return [];
  try {
    const raw = readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function writeDevStore<T>(filePath: string, entries: T[]): void {
  writeFileSync(filePath, JSON.stringify(entries, null, 2), 'utf-8');
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function parseJsonObject(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return null;
    }
    return raw as Record<string, unknown>;
  } catch {
    return null;
  }
}
