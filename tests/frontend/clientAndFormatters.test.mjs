import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const feRoot = path.resolve(__dirname, '../../FE');

function createStorageMock(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('Frontend Client, Error Normalizer & Secret Audit', () => {
  test('Axios client attaches Bearer JWT, clears token on 401, and handles network errors', async () => {
    const origFetch = globalThis.fetch;
    const origStorage = globalThis.sessionStorage;
    const storage = createStorageMock({ smartlibToken: 'test-jwt-abc' });
    globalThis.sessionStorage = storage;

    const seenHeaders = [];
    globalThis.fetch = async (url, init) => {
      seenHeaders.push({ url, headers: init.headers });
      if (url.includes('/unauthorized')) {
        return new Response(JSON.stringify({ success: false, message: 'Token expired' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url.includes('/network-down')) {
        throw new Error('ECONNREFUSED');
      }
      return new Response(JSON.stringify({ success: true, ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    try {
      const { get, ApiError } = await import('../../FE/src/api/client.js');
      const ok = await get('/health');
      assert.equal(ok.ok, true);
      assert.equal(seenHeaders[0].headers.Authorization, 'Bearer test-jwt-abc');

      await assert.rejects(() => get('/unauthorized'), (err) => {
        assert.ok(err instanceof ApiError);
        assert.equal(err.status, 401);
        assert.equal(err.message, 'Token expired');
        return true;
      });
      assert.equal(storage.getItem('smartlibToken'), null);

      await assert.rejects(() => get('/network-down'), (err) => {
        assert.ok(err instanceof ApiError);
        assert.equal(err.status, 0);
        return true;
      });
    } finally {
      globalThis.fetch = origFetch;
      globalThis.sessionStorage = origStorage;
    }
  });

  test('formatters and errorHandler handle edge cases safely', async () => {
    const { formatDate, formatRoleLabel } = await import('../../FE/src/utils/formatters.js');
    const { normalizeApiError } = await import('../../FE/src/utils/errorHandler.js');

    assert.equal(formatDate(null), '—');
    assert.equal(formatDate('not-a-date'), '—');
    assert.equal(formatRoleLabel('library_admin'), 'Library Admin');
    assert.equal(formatRoleLabel('faculty'), 'Faculty');
    assert.equal(formatRoleLabel('student'), 'Student');

    assert.equal(normalizeApiError({ response: { status: 403, data: {} } }).status, 403);
    assert.match(normalizeApiError({ code: 'ECONNABORTED' }).message, /timed out/i);
  });

  test('FE source and .env.example never embed backend secrets or x-admin-secret', () => {
    const forbidden = [
      'MONGO_URI',
      'MONGODB_URI',
      'JWT_SECRET',
      'ADMIN_SECRET',
      'ADMIN_KEY',
      'INITIAL_ADMIN_EMAIL',
      'INITIAL_ADMIN_PASSWORD',
      'x-admin-secret',
    ];
    const files = [path.join(feRoot, '.env.example')];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else files.push(full);
      }
    };
    walk(path.join(feRoot, 'src'));

    for (const file of files) {
      const text = fs.readFileSync(file, 'utf8');
      for (const word of forbidden) {
        assert.equal(text.includes(word), false, `Found "${word}" in ${file}`);
      }
    }
  });
});
