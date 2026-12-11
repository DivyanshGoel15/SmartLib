const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const ce2Root = path.resolve(__dirname, '../../CE2');
const mongoose = require(path.join(ce2Root, 'node_modules/mongoose'));
const User = require(path.join(ce2Root, 'models/User'));
const { signToken, verifyToken } = require(path.join(ce2Root, 'utils/authTokens'));
const { authenticate } = require(path.join(ce2Root, 'middleware/auth'));
const { getMe } = require(path.join(ce2Root, 'controllers/authController'));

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
    },
  };
}

describe('E2E Auth Token Lifecycle Flow', () => {
  test('signed token restores user profile via authenticate -> getMe and rejects tampered tokens', async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'e2e-test-secret-key-32-characters';
    const userId = new mongoose.Types.ObjectId().toString();
    const origFindById = User.findById;
    const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    User.findById = async () => ({
      _id: userId,
      id: userId,
      role: 'student',
      email: 'e2e@university.edu',
      name: 'E2E Student',
      department: 'CSE',
      toJSON() {
        return {
          id: this.id,
          role: this.role,
          email: this.email,
          name: this.name,
          department: this.department,
        };
      },
    });

    try {
      const token = signToken({
        id: userId,
        role: 'student',
        email: 'e2e@university.edu',
        name: 'E2E Student',
        department: 'CSE',
      });
      assert.ok(verifyToken(token));

      const req = { headers: { authorization: `Bearer ${token}` }, baseUrl: '/api/auth' };
      const res = createMockRes();
      let passedAuth = false;
      await authenticate(req, res, () => {
        passedAuth = true;
      });
      assert.equal(passedAuth, true);

      const meRes = createMockRes();
      await getMe(req, meRes, () => {});
      assert.equal(meRes.statusCode, 200);
      assert.equal(meRes.body.success, true);
      assert.equal(meRes.body.user.email, 'e2e@university.edu');

      // Tampered token must fail with 401
      const badReq = { headers: { authorization: `Bearer ${token}tamper` }, baseUrl: '/api/auth' };
      const badRes = createMockRes();
      let passedBad = false;
      await authenticate(badReq, badRes, () => {
        passedBad = true;
      });
      assert.equal(passedBad, false);
      assert.equal(badRes.statusCode, 401);
    } finally {
      User.findById = origFindById;
      if (origReadyState) {
        Object.defineProperty(mongoose.connection, 'readyState', origReadyState);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });
});
