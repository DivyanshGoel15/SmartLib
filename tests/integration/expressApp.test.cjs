const { test, describe } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'smartlib-integration-test-secret-key-32b';

const app = require('../../backend/server');
const { injectRequest } = require('../helpers/expressTestClient.cjs');

describe('Integration: Express App Routing, Health, CORS & DB Guard', () => {
  test('GET / and GET /api/health respond with expected metadata', async () => {
    const rootRes = await injectRequest(app, { method: 'GET', url: '/' });
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.json.message, 'SmartLib Backend API is running');
    assert.ok(rootRes.json.endpoints.resources);
    assert.ok(rootRes.json.endpoints.reservations);

    const healthRes = await injectRequest(app, { method: 'GET', url: '/api/health' });
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.json.status, 'ok');
    assert.ok(healthRes.json.database);
  });

  test('unknown routes return JSON 404 from centralized error handler', async () => {
    const res = await injectRequest(app, { method: 'GET', url: '/api/does-not-exist-route' });
    assert.equal(res.status, 404);
    assert.equal(res.json.success, false);
    assert.match(res.json.message, /Not Found/i);
  });

  test('CORS preflight allows Vite dev origin http://localhost:5173 in non-production', async () => {
    const res = await injectRequest(app, {
      method: 'OPTIONS',
      url: '/api/resources',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'POST'
      }
    });
    assert.ok([200, 204].includes(res.status));
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
  });

  test('database-backed endpoints return 503 when MongoDB is disconnected', async () => {
    const res = await injectRequest(app, { method: 'GET', url: '/api/resources' });
    assert.equal(res.status, 503);
    assert.equal(res.json.success, false);
    assert.match(res.json.message, /Database connection is currently unavailable/i);
  });
});
