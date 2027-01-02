import { after, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      !/\.[a-z]+$/i.test(specifier) &&
      context.parentURL?.startsWith('file:')
    ) {
      const candidate = fileURLToPath(new URL(`${specifier}.ts`, context.parentURL));
      if (existsSync(candidate)) {
        return { url: pathToFileURL(candidate).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const tempDir = mkdtempSync(join(tmpdir(), 'krisxmaria-test-'));
const rsvpStoreFile = join(tempDir, 'rsvps.json');
const contactsStoreFile = join(tempDir, 'contacts.json');

delete process.env.DATABASE_URL;
process.env.NODE_ENV = 'development';
process.env.DEV_RSVP_STORE_PATH = rsvpStoreFile;
process.env.DEV_CONTACTS_STORE_PATH = contactsStoreFile;

const rsvpRoute = await import('../src/pages/api/rsvp.ts');
const contactsRoute = await import('../src/pages/api/contacts.ts');

function jsonRequest(
  url: string,
  method: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Request {
  const init: RequestInit = {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  };
  return new Request(url, init);
}

function makeCtx(request: Request) {
  return {
    request,
    url: new URL(request.url),
  } as Parameters<typeof rsvpRoute.POST>[0];
}

beforeEach(() => {
  writeFileSync(rsvpStoreFile, '[]', 'utf-8');
  writeFileSync(contactsStoreFile, '[]', 'utf-8');
  delete process.env.CONTACTS_ADMIN_KEY;
});

after(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

describe('normalizePhone', () => {
  it('normalizes Indonesian local and international numbers and truncates to 20 digits', () => {
    assert.equal(contactsRoute.normalizePhone('0812-3456-789'), '628123456789');
    assert.equal(contactsRoute.normalizePhone('+62 812 345'), '62812345');
    assert.equal(contactsRoute.normalizePhone('   '), '');
    assert.equal(contactsRoute.normalizePhone(null), '');
    assert.equal(contactsRoute.normalizePhone('08' + '1'.repeat(30)).length, 20);
  });
});

describe('POST /api/rsvp', () => {
  it('rejects missing guest name with 400', async () => {
    const res = await rsvpRoute.POST(
      makeCtx(
        jsonRequest('http://localhost/api/rsvp', 'POST', {
          guest_name: '   ',
          attendance: 'hadir',
          guest_count: 2,
          event_choice: 'keduanya',
        }),
      ),
    );
    assert.equal(res.status, 400);
  });

  it('rejects invalid attendance status with 400', async () => {
    const res = await rsvpRoute.POST(
      makeCtx(
        jsonRequest('http://localhost/api/rsvp', 'POST', {
          guest_name: 'Budi',
          attendance: 'maybe',
          guest_count: 2,
          event_choice: 'keduanya',
        }),
      ),
    );
    assert.equal(res.status, 400);
  });

  it('forces guest_count=0 and event_choice=none when tidak_hadir', async () => {
    const res = await rsvpRoute.POST(
      makeCtx(
        jsonRequest('http://localhost/api/rsvp', 'POST', {
          guest_name: 'Sari',
          attendance: 'tidak_hadir',
          guest_count: 4,
          event_choice: 'resepsi',
          message: 'Selamat menempuh hidup baru!',
        }),
      ),
    );
    assert.equal(res.status, 201);
    const data = (await res.json()) as {
      entry: { guest_count: number; event_choice: string; ip_hash?: string };
      summary: { totalResponses: number; attendingGuests: number; wishesCount: number };
    };
    assert.equal(data.entry.guest_count, 0);
    assert.equal(data.entry.event_choice, 'none');
    assert.equal('ip_hash' in data.entry, false);
    assert.equal(data.summary.totalResponses, 1);
    assert.equal(data.summary.attendingGuests, 0);
    assert.equal(data.summary.wishesCount, 1);
  });

  it('silently ignores honeypot submissions without storing', async () => {
    const postRes = await rsvpRoute.POST(
      makeCtx(
        jsonRequest('http://localhost/api/rsvp', 'POST', {
          guest_name: 'Bot',
          attendance: 'hadir',
          guest_count: 2,
          event_choice: 'keduanya',
          website: 'https://spam.example',
        }),
      ),
    );
    assert.equal(postRes.status, 201);

    const getRes = await rsvpRoute.GET(makeCtx(jsonRequest('http://localhost/api/rsvp', 'GET')));
    const data = (await getRes.json()) as { entries: unknown[] };
    assert.equal(data.entries.length, 0);
  });

  it('rate limits the 11th request from the same IP within 10 minutes', async () => {
    for (let i = 0; i < 10; i++) {
      const res = await rsvpRoute.POST(
        makeCtx(
          jsonRequest(
            'http://localhost/api/rsvp',
            'POST',
            {
              guest_name: `Tamu ${i}`,
              attendance: 'hadir',
              guest_count: 1,
              event_choice: 'keduanya',
              message: '',
            },
            { 'x-forwarded-for': '203.0.113.10' },
          ),
        ),
      );
      assert.equal(res.status, 201);
    }

    const blocked = await rsvpRoute.POST(
      makeCtx(
        jsonRequest(
          'http://localhost/api/rsvp',
          'POST',
          {
            guest_name: 'Tamu 11',
            attendance: 'hadir',
            guest_count: 1,
            event_choice: 'keduanya',
            message: '',
          },
          { 'x-forwarded-for': '203.0.113.10' },
        ),
      ),
    );
    assert.equal(blocked.status, 429);
  });
});

describe('/api/contacts', () => {
  it('requires X-Admin-Key when CONTACTS_ADMIN_KEY is configured', async () => {
    process.env.CONTACTS_ADMIN_KEY = 'secret-test-key';

    const missing = await contactsRoute.GET(
      makeCtx(jsonRequest('http://localhost/api/contacts', 'GET')),
    );
    assert.equal(missing.status, 401);

    const wrong = await contactsRoute.GET(
      makeCtx(
        jsonRequest('http://localhost/api/contacts', 'GET', undefined, {
          'X-Admin-Key': 'wrong-key',
        }),
      ),
    );
    assert.equal(wrong.status, 401);

    const valid = await contactsRoute.GET(
      makeCtx(
        jsonRequest('http://localhost/api/contacts', 'GET', undefined, {
          'X-Admin-Key': 'secret-test-key',
        }),
      ),
    );
    assert.equal(valid.status, 200);
  });

  it('supports single POST, bulk POST, GET, PATCH, DELETE single, and DELETE all', async () => {
    process.env.CONTACTS_ADMIN_KEY = 'secret-test-key';
    const auth = { 'X-Admin-Key': 'secret-test-key' };

    // Single POST
    const singleRes = await contactsRoute.POST(
      makeCtx(
        jsonRequest(
          'http://localhost/api/contacts',
          'POST',
          { guest_name: 'Bapak Budi', phone: '0812-0000-1111' },
          auth,
        ),
      ),
    );
    assert.equal(singleRes.status, 201);
    const singleData = (await singleRes.json()) as {
      created: Array<{ id: number; phone: string; sent: boolean }>;
    };
    assert.equal(singleData.created.length, 1);
    assert.equal(singleData.created[0].phone, '6281200001111');
    const firstId = singleData.created[0].id;

    // Bulk POST
    const bulkRes = await contactsRoute.POST(
      makeCtx(
        jsonRequest(
          'http://localhost/api/contacts',
          'POST',
          {
            guests: [
              { guest_name: 'Keluarga A', phone: '08111' },
              { guest_name: '   ', phone: '' },
              { guest_name: 'Keluarga B', phone: '' },
            ],
          },
          auth,
        ),
      ),
    );
    assert.equal(bulkRes.status, 201);
    const bulkData = (await bulkRes.json()) as { created: Array<{ id: number }> };
    assert.equal(bulkData.created.length, 2);

    // PATCH sent status
    const patchRes = await contactsRoute.PATCH(
      makeCtx(
        jsonRequest(
          'http://localhost/api/contacts',
          'PATCH',
          { id: firstId, sent: true },
          auth,
        ),
      ),
    );
    assert.equal(patchRes.status, 200);
    const patchData = (await patchRes.json()) as { contact: { sent: boolean } };
    assert.equal(patchData.contact.sent, true);

    // DELETE single
    const delOneRes = await contactsRoute.DELETE(
      makeCtx(
        jsonRequest(`http://localhost/api/contacts?id=${firstId}`, 'DELETE', undefined, auth),
      ),
    );
    assert.equal(delOneRes.status, 200);

    // GET remaining
    const listAfterOne = await contactsRoute.GET(
      makeCtx(jsonRequest('http://localhost/api/contacts', 'GET', undefined, auth)),
    );
    const listData = (await listAfterOne.json()) as { contacts: unknown[] };
    assert.equal(listData.contacts.length, 2);

    // DELETE all
    const delAllRes = await contactsRoute.DELETE(
      makeCtx(
        jsonRequest('http://localhost/api/contacts', 'DELETE', { all: true }, auth),
      ),
    );
    assert.equal(delAllRes.status, 200);
    const delAllData = (await delAllRes.json()) as { deletedCount: number };
    assert.equal(delAllData.deletedCount, 2);
  });
});
