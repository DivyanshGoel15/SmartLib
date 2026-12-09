const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { requireBackendModule } = require('../helpers/expressTestClient.cjs');
const mongoose = requireBackendModule('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'smartlib-auth-reg-test-secret-key-32b';

const User = require('../../backend/models/User');
const { register } = require('../../backend/controllers/authController');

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

describe('Auth Registration: Mandatory Student Roll Number & Faculty Evaluation Code', () => {
  test('student registration rejects missing or blank rollNumber with HTTP 400', async () => {
    for (const badRoll of [undefined, '', '   ']) {
      const res = createMockRes();
      await register(
        {
          body: {
            name: 'Anvi Student',
            email: 'anvi.roll@university.edu',
            password: 'Password123!',
            role: 'student',
            department: 'CSE',
            year: '2nd Year',
            rollNumber: badRoll
          }
        },
        res,
        err => { throw err; }
      );
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /roll number is required/i);
    }
  });

  test('student registration succeeds with valid rollNumber and saves trimmed value', async () => {
    const origFindOne = User.findOne;
    const origCreate = User.create;
    let createdPayload = null;

    User.findOne = async () => null;
    User.create = async payload => {
      createdPayload = payload;
      const fakeId = new mongoose.Types.ObjectId();
      return {
        _id: fakeId,
        ...payload,
        toJSON() {
          return {
            id: String(fakeId),
            name: this.name,
            email: this.email,
            role: this.role,
            department: this.department,
            year: this.year,
            rollNumber: this.rollNumber
          };
        }
      };
    };

    try {
      const res = createMockRes();
      await register(
        {
          body: {
            name: 'Anvi Student',
            email: 'anvi.valid@university.edu',
            password: 'Password123!',
            role: 'student',
            department: 'CSE',
            year: '3rd Year',
            rollNumber: '  22CS101  '
          }
        },
        res,
        err => { throw err; }
      );
      assert.equal(res.statusCode, 201);
      assert.equal(res.body.success, true);
      assert.ok(res.body.token);
      assert.equal(createdPayload.rollNumber, '22CS101');
      assert.equal(res.body.user.rollNumber, '22CS101');
    } finally {
      User.findOne = origFindOne;
      User.create = origCreate;
    }
  });

  test('faculty registration rejects invalid auth code with HTTP 403', async () => {
    const prevSecret = process.env.FACULTY_REGISTRATION_SECRET;
    process.env.FACULTY_REGISTRATION_SECRET = 'TEST_FACULTY_AUTH_CODE';

    try {
      const res = createMockRes();
      await register(
        {
          body: {
            name: 'Dr. Meera',
            email: 'meera@university.edu',
            password: 'Password123!',
            role: 'faculty',
            department: 'CSE',
            facultySecret: 'WRONG_CODE'
          }
        },
        res,
        err => { throw err; }
      );
      assert.equal(res.statusCode, 403);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /faculty authorization code/i);
    } finally {
      if (prevSecret === undefined) delete process.env.FACULTY_REGISTRATION_SECRET;
      else process.env.FACULTY_REGISTRATION_SECRET = prevSecret;
    }
  });

  test('faculty registration returns configuration error when FACULTY_REGISTRATION_SECRET is unset', async () => {
    const prevSecret = process.env.FACULTY_REGISTRATION_SECRET;
    delete process.env.FACULTY_REGISTRATION_SECRET;

    try {
      const res = createMockRes();
      await register(
        {
          body: {
            name: 'Dr. Meera',
            email: 'meera.missing@university.edu',
            password: 'Password123!',
            role: 'faculty',
            department: 'CSE',
            facultySecret: 'ANY_CODE'
          }
        },
        res,
        err => { throw err; }
      );
      assert.equal(res.statusCode, 403);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /not configured on the server/i);
    } finally {
      if (prevSecret === undefined) delete process.env.FACULTY_REGISTRATION_SECRET;
      else process.env.FACULTY_REGISTRATION_SECRET = prevSecret;
    }
  });

  test('faculty registration succeeds with configured FACULTY_REGISTRATION_SECRET and assigns faculty role only', async () => {
    const prevSecret = process.env.FACULTY_REGISTRATION_SECRET;
    process.env.FACULTY_REGISTRATION_SECRET = 'TEST_FACULTY_AUTH_CODE';

    const origFindOne = User.findOne;
    const origCreate = User.create;
    let createdPayload = null;

    User.findOne = async () => null;
    User.create = async payload => {
      createdPayload = payload;
      const fakeId = new mongoose.Types.ObjectId();
      return {
        _id: fakeId,
        ...payload,
        toJSON() {
          return {
            id: String(fakeId),
            name: this.name,
            email: this.email,
            role: this.role,
            department: this.department
          };
        }
      };
    };

    try {
      const res = createMockRes();
      await register(
        {
          body: {
            name: 'Dr. Meera',
            email: 'meera.ok@university.edu',
            password: 'Password123!',
            role: 'faculty',
            department: 'CSE',
            facultySecret: 'TEST_FACULTY_AUTH_CODE'
          }
        },
        res,
        err => { throw err; }
      );
      assert.equal(res.statusCode, 201);
      assert.equal(res.body.success, true);
      assert.ok(res.body.token);
      assert.equal(createdPayload.role, 'faculty');
      assert.equal(res.body.user.role, 'faculty');
    } finally {
      User.findOne = origFindOne;
      User.create = origCreate;
      if (prevSecret !== undefined) process.env.FACULTY_REGISTRATION_SECRET = prevSecret;
    }
  });
});
