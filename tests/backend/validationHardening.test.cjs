const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { requireBackendModule } = require('../helpers/expressTestClient.cjs');
const mongoose = requireBackendModule('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'smartlib-root-backend-test-secret-key';

const { login } = require('../../backend/controllers/authController');
const { getExamsByDepartment, createExam } = require('../../backend/controllers/examController');
const { createStudent, deleteUser } = require('../../backend/controllers/userController');
const { createResource, updateResource } = require('../../backend/controllers/resourceController');
const { getReservations, createReservation } = require('../../backend/controllers/reservationController');
const seatRoutes = require('../../backend/routes/seatRoutes');
const Exam = require('../../backend/models/Exam');
const Resource = require('../../backend/models/Resource');
const Reservation = require('../../backend/models/Reservation');
const User = require('../../backend/models/User');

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

  test('createExam validates startDate/endDate types, academic year, and defaults blank optional fields', async () => {
    const baseUser = { _id: new mongoose.Types.ObjectId(), role: 'faculty', department: 'CSE', name: 'Prof' };

    const badYearRes = createMockRes();
    await createExam(
      { user: baseUser, body: { name: 'OS', department: 'CSE', year: '5th Year', startDate: '2026-12-10' } },
      badYearRes,
      err => { throw err; }
    );
    assert.equal(badYearRes.statusCode, 400);

    const badDateTypeRes = createMockRes();
    await createExam(
      { user: baseUser, body: { name: 'OS', department: 'CSE', startDate: { $gt: '' } } },
      badDateTypeRes,
      err => { throw err; }
    );
    assert.equal(badDateTypeRes.statusCode, 400);

    const origCreate = Exam.create;
    let capturedPayload = null;
    Exam.create = async payload => {
      capturedPayload = payload;
      return payload;
    };

    try {
      const okRes = createMockRes();
      await createExam(
        { user: baseUser, body: { name: 'OS', department: 'CSE', year: '   ', startDate: '2026-12-10', endDate: '   ' } },
        okRes,
        err => { throw err; }
      );
      assert.equal(okRes.statusCode, 201);
      assert.equal(capturedPayload.year, 'All Years');
      assert.equal(capturedPayload.startDate.getTime(), capturedPayload.endDate.getTime());
    } finally {
      Exam.create = origCreate;
    }
  });

  test('createStudent rejects invalid year and deleteUser protects admins and active-reservation students', async () => {
    const resBadYear = createMockRes();
    await createStudent(
      {
        body: {
          name: 'Student One',
          studentId: 'STU99',
          email: 's99@university.edu',
          department: 'CSE',
          year: 'Postdoc',
          password: 'Password1!'
        }
      },
      resBadYear,
      err => { throw err; }
    );
    assert.equal(resBadYear.statusCode, 400);

    const origFindById = User.findById;
    const origFindOne = User.findOne;
    const origResFindOne = Reservation.findOne;

    try {
      User.findById = async () => ({
        _id: new mongoose.Types.ObjectId(),
        role: 'library_admin',
        email: 'admin@university.edu'
      });
      const resAdmin = createMockRes();
      await deleteUser({ params: { id: String(new mongoose.Types.ObjectId()) } }, resAdmin, err => { throw err; });
      assert.equal(resAdmin.statusCode, 403);

      User.findById = async () => ({
        _id: new mongoose.Types.ObjectId(),
        role: 'student',
        studentId: 'STU001',
        email: 'stu@university.edu'
      });
      Reservation.findOne = async () => ({ _id: new mongoose.Types.ObjectId(), status: 'active' });
      const resActive = createMockRes();
      await deleteUser({ params: { id: String(new mongoose.Types.ObjectId()) } }, resActive, err => { throw err; });
      assert.equal(resActive.statusCode, 400);
    } finally {
      User.findById = origFindById;
      User.findOne = origFindOne;
      Reservation.findOne = origResFindOne;
    }
  });
});
