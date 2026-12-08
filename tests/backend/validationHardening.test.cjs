const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { requireBackendModule } = require('../helpers/expressTestClient.cjs');
const mongoose = requireBackendModule('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'smartlib-root-backend-test-secret-key';

const { login } = require('../../backend/controllers/authController');
const { getExamsByDepartment, createExam } = require('../../backend/controllers/examController');
const { createResource, updateResource } = require('../../backend/controllers/resourceController');
const { getReservations, createReservation } = require('../../backend/controllers/reservationController');
const seatRoutes = require('../../backend/routes/seatRoutes');
const Resource = require('../../backend/models/Resource');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

describe('Backend Input Type & Query Validation Hardening', () => {
  test('login rejects non-string email or password with HTTP 400 instead of crashing', async () => {
    const res = createMockRes();
    await login(
      { body: { email: { $ne: '' }, password: ['bad'] } },
      res,
      err => { throw err; }
    );
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  });

  test('getExamsByDepartment rejects non-string year query parameter with HTTP 400', async () => {
    const res = createMockRes();
    await getExamsByDepartment(
      { params: { dept: 'CSE' }, query: { year: { $ne: '1st Year' } } },
      res,
      err => { throw err; }
    );
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  });

  test('createExam rejects non-string name or optional fields with HTTP 400', async () => {
    const req = {
      user: { _id: new mongoose.Types.ObjectId(), role: 'faculty', department: 'CSE', name: 'Prof' },
      body: { name: { bad: 1 }, department: 'CSE', startDate: '2026-12-10' }
    };
    const res = createMockRes();
    await createExam(req, res, err => { throw err; });
    assert.equal(res.statusCode, 400);

    const req2 = {
      user: { _id: new mongoose.Types.ObjectId(), role: 'faculty', department: 'CSE', name: 'Prof' },
      body: { name: 'Valid Exam', department: 'CSE', startDate: '2026-12-10', venue: { $gt: '' } }
    };
    const res2 = createMockRes();
    await createExam(req2, res2, err => { throw err; });
    assert.equal(res2.statusCode, 400);
  });

  test('createResource and updateResource reject non-string or empty name/department with HTTP 400', async () => {
    const res1 = createMockRes();
    await createResource(
      { body: { name: 12345, department: 'CSE', totalQuantity: 3 } },
      res1,
      err => { throw err; }
    );
    assert.equal(res1.statusCode, 400);

    const origFindOne = Resource.findOne;
    Resource.findOne = async () => ({
      _id: new mongoose.Types.ObjectId(),
      customId: 'RES001',
      totalQuantity: 5,
      availableQuantity: 5
    });

    try {
      const res2 = createMockRes();
      await updateResource(
        { params: { id: 'RES001' }, body: { name: '   ' } },
        res2,
        err => { throw err; }
      );
      assert.equal(res2.statusCode, 400);
    } finally {
      Resource.findOne = origFindOne;
    }
  });

  test('getReservations and createReservation reject non-string query/body identifiers with HTTP 400', async () => {
    const res1 = createMockRes();
    await getReservations(
      { user: { _id: new mongoose.Types.ObjectId(), role: 'student' }, query: { status: { $ne: 'active' } } },
      res1,
      err => { throw err; }
    );
    assert.equal(res1.statusCode, 400);

    const res2 = createMockRes();
    await createReservation(
      { user: { _id: new mongoose.Types.ObjectId(), role: 'student' }, body: { resourceId: { $ne: '' } } },
      res2,
      err => { throw err; }
    );
    assert.equal(res2.statusCode, 400);
  });

  test('GET /api/seats rejects non-string department query parameter with HTTP 400', async () => {
    const layer = seatRoutes.stack.find(item => item.route && item.route.path === '/' && item.route.methods.get);
    const handler = layer.route.stack[layer.route.stack.length - 1].handle;
    const res = createMockRes();
    await handler({ query: { department: { $ne: 'CSE' } } }, res, err => { throw err; });
    assert.equal(res.statusCode, 400);
  });
});
