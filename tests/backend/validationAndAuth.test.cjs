const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const ce2Root = path.resolve(__dirname, '../../CE2');
const mongoose = require(path.join(ce2Root, 'node_modules/mongoose'));
const User = require(path.join(ce2Root, 'models/User'));
const { authenticate, requireRole } = require(path.join(ce2Root, 'middleware/auth'));
const { signToken } = require(path.join(ce2Root, 'utils/authTokens'));
const { createExam } = require(path.join(ce2Root, 'controllers/examController'));
const { register, login } = require(path.join(ce2Root, 'controllers/authController'));

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('Backend Auth, Role & Exam Validation', () => {
  test('register rejects public admin/library_admin role escalation with 403', async () => {
    const req = {
      body: {
        name: 'Attacker',
        email: 'attacker@university.edu',
        password: 'Password@123',
        role: 'library_admin',
        department: 'CSE',
      },
    };
    const res = createMockRes();
    await register(req, res, () => {});
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.success, false);
  });

  test('login rejects missing credentials with 400', async () => {
    const req = { body: { email: '', password: '' } };
    const res = createMockRes();
    await login(req, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  });

  test('authenticate rejects missing token and legacy x-admin-secret with 401', async () => {
    const req = { headers: { 'x-admin-secret': 'anything' }, baseUrl: '/api/users' };
    const res = createMockRes();
    let nextCalled = false;
    await authenticate(req, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  test('authenticate accepts valid signed JWT and requireRole enforces permissions', async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'root-test-secret-key-32-characters';
    const userId = new mongoose.Types.ObjectId().toString();
    const origFindById = User.findById;
    const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    User.findById = async () => ({
      _id: userId,
      id: userId,
      role: 'student',
      email: 's@u.edu',
      name: 'Stu',
      department: 'CSE',
    });

    try {
      const token = signToken({ id: userId, role: 'student', email: 's@u.edu', name: 'Stu', department: 'CSE' });
      const req = { headers: { authorization: `Bearer ${token}` }, baseUrl: '/api/auth' };
      const res = createMockRes();
      let nextCalled = false;
      await authenticate(req, res, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, true);
      assert.equal(req.user.role, 'student');

      const roleRes = createMockRes();
      let roleNext = false;
      requireRole('library_admin', 'admin')(req, roleRes, () => {
        roleNext = true;
      });
      assert.equal(roleNext, false);
      assert.equal(roleRes.statusCode, 403);
    } finally {
      User.findById = origFindById;
      if (origReadyState) {
        Object.defineProperty(mongoose.connection, 'readyState', origReadyState);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });

  test('createExam rejects endDate earlier than startDate with 400', async () => {
    const req = {
      user: { role: 'faculty', department: 'CSE', name: 'Prof', id: 'f1' },
      body: {
        name: 'OS Midsem',
        department: 'CSE',
        startDate: '2026-12-20',
        endDate: '2026-12-10',
      },
    };
    const res = createMockRes();
    await createExam(req, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  });
});
