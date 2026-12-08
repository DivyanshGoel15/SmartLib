import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, '..');

function createStorageMock(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    }
  };
}

describe('Anvi Frontend API Client & Feature API Modules', () => {
  test('shared client attaches Bearer JWT from smartlibToken, never sends x-admin-secret, and surfaces backend errors', async () => {
    const calls = [];
    const origFetch = globalThis.fetch;
    const origSessionStorage = globalThis.sessionStorage;

    globalThis.sessionStorage = createStorageMock({ smartlibToken: 'jwt-test-token-123' });
    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });
      if (url.includes('/error-case')) {
        return new Response(
          JSON.stringify({ success: false, message: 'Maximum 2 active resource reservations allowed.' }),
          { status: 400, headers: { 'content-type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: true, data: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };

    try {
      const { apiClient, ApiError } = await import('../src/api/client.js');
      const ok = await apiClient.get('/resources', { params: { type: 'Book', search: 'Algo' } });
      assert.equal(ok.success, true);
      assert.equal(calls[0].url, 'http://localhost:5000/api/resources?type=Book&search=Algo');
      assert.equal(calls[0].init.headers.Authorization, 'Bearer jwt-test-token-123');
      assert.equal(calls[0].init.headers['x-admin-secret'], undefined);

      await assert.rejects(
        () => apiClient.post('/error-case', { resourceId: 'RES001' }),
        err => {
          assert.ok(err instanceof ApiError);
          assert.equal(err.status, 400);
          assert.equal(err.message, 'Maximum 2 active resource reservations allowed.');
          return true;
        }
      );
    } finally {
      globalThis.fetch = origFetch;
      globalThis.sessionStorage = origSessionStorage;
    }
  });

  test('resourcesApi supports list filters, getById, create, PUT/PATCH update, and delete', async () => {
    const calls = [];
    const origFetch = globalThis.fetch;
    const origSessionStorage = globalThis.sessionStorage;

    globalThis.sessionStorage = createStorageMock({ smartlibToken: 'admin-jwt' });
    globalThis.fetch = async (url, init) => {
      calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
      return new Response(JSON.stringify({ success: true, data: { id: 'RES001' } }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };

    try {
      const resourcesApi = await import('../src/api/resourcesApi.js');

      await resourcesApi.getResources({ type: 'All', department: 'CSE', search: 'Networks' });
      assert.equal(
        calls[0].url,
        'http://localhost:5000/api/resources?department=CSE&search=Networks'
      );
      assert.equal(calls[0].method, 'GET');

      await resourcesApi.getResourceById('RES001');
      assert.equal(calls[1].url, 'http://localhost:5000/api/resources/RES001');

      await resourcesApi.createResource({
        name: 'Compiler Design',
        type: 'Book',
        department: 'CSE',
        totalQuantity: 5,
        availableQuantity: 5
      });
      assert.equal(calls[2].method, 'POST');
      assert.equal(calls[2].body.name, 'Compiler Design');

      await resourcesApi.updateResource('RES001', { totalQuantity: 6 });
      assert.equal(calls[3].method, 'PUT');

      await resourcesApi.patchResource('RES001', { availableQuantity: 4 });
      assert.equal(calls[4].method, 'PATCH');

      await resourcesApi.deleteResource('RES001');
      assert.equal(calls[5].method, 'DELETE');
    } finally {
      globalThis.fetch = origFetch;
      globalThis.sessionStorage = origSessionStorage;
    }
  });

  test('reservationsApi supports getReservations, create, return, and delete', async () => {
    const calls = [];
    const origFetch = globalThis.fetch;
    const origSessionStorage = globalThis.sessionStorage;

    globalThis.sessionStorage = createStorageMock({ smartlibToken: 'student-jwt' });
    globalThis.fetch = async (url, init) => {
      calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
      return new Response(JSON.stringify({ success: true, data: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };

    try {
      const reservationsApi = await import('../src/api/reservationsApi.js');

      await reservationsApi.getReservations({ status: 'active', resourceId: 'RES001' });
      assert.equal(
        calls[0].url,
        'http://localhost:5000/api/reservations?status=active&resourceId=RES001'
      );

      await reservationsApi.createReservation({ resourceId: 'RES001', resourceName: 'DSA' });
      assert.equal(calls[1].url, 'http://localhost:5000/api/reservations');
      assert.equal(calls[1].method, 'POST');

      await reservationsApi.returnReservation('RSV101');
      assert.equal(calls[2].url, 'http://localhost:5000/api/reservations/RSV101/return');
      assert.equal(calls[2].method, 'POST');

      await reservationsApi.cancelReservation('RSV101');
      assert.equal(calls[3].url, 'http://localhost:5000/api/reservations/RSV101');
      assert.equal(calls[3].method, 'PATCH');
      assert.deepEqual(calls[3].body, { status: 'cancelled' });

      await reservationsApi.deleteReservation('RSV101');
      assert.equal(calls[4].url, 'http://localhost:5000/api/reservations/RSV101');
      assert.equal(calls[4].method, 'DELETE');
    } finally {
      globalThis.fetch = origFetch;
      globalThis.sessionStorage = origSessionStorage;
    }
  });

  test('frontend never exposes backend secrets or x-admin-secret', () => {
    const forbidden = [
      'MONGO_URI',
      'MONGODB_URI',
      'JWT_SECRET',
      'ADMIN_SECRET',
      'ADMIN_KEY',
      'INITIAL_ADMIN_EMAIL',
      'INITIAL_ADMIN_PASSWORD',
      'x-admin-secret'
    ];

    const filesToScan = [path.join(frontendRoot, '.env.example')];
    const walk = dir => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else filesToScan.push(full);
      }
    };
    walk(path.join(frontendRoot, 'src'));

    for (const filePath of filesToScan) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const token of forbidden) {
        assert.equal(
          content.includes(token),
          false,
          `Forbidden secret/header "${token}" must not appear in ${path.relative(frontendRoot, filePath)}`
        );
      }
    }
  });
});
