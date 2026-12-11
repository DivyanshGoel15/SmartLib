const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');

const ce2Root = path.resolve(__dirname, '../../CE2');
const app = require(path.join(ce2Root, 'server'));
const { resolveCorsOptions } = require(path.join(ce2Root, 'utils/corsConfig'));

function startEphemeralServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

describe('Express App Integration & CORS Configuration', () => {
  test('GET /api/health returns 200 JSON and OPTIONS preflight allows http://localhost:5173', async () => {
    const { server, baseUrl } = await startEphemeralServer();
    try {
      const healthRes = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'http://localhost:5173' },
      });
      assert.equal(healthRes.status, 200);
      assert.equal(healthRes.headers.get('access-control-allow-origin'), 'http://localhost:5173');
      const json = await healthRes.json();
      assert.equal(json.status, 'ok');
      assert.ok(json.database);

      const preflightRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'http://localhost:5173',
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type,Authorization',
        },
      });
      assert.equal(preflightRes.status, 204);
      assert.equal(preflightRes.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    } finally {
      await new Promise((r) => server.close(r));
    }
  });

  test('resolveCorsOptions rejects wildcard in production and accepts explicit FRONTEND_URL', () => {
    assert.throws(
      () => resolveCorsOptions({ NODE_ENV: 'production', CLIENT_ORIGIN: '*' }),
      /CLIENT_ORIGIN must list explicit trusted origins/i
    );
    const prod = resolveCorsOptions({
      NODE_ENV: 'production',
      CLIENT_ORIGIN: 'https://smartlib.example.com',
    });
    assert.deepEqual(prod.origin, ['https://smartlib.example.com']);
  });
});
