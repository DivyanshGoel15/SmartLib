const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'anvi-route-security-test-secret-key';

const resourceRoutes = require('../routes/resourceRoutes');
const reservationRoutes = require('../routes/reservationRoutes');
const { authenticate } = require('../middleware/auth');
const Reservation = require('../models/Reservation');
const Resource = require('../models/Resource');
const {
  getReservations,
  createReservation,
  updateReservation,
  returnReservation,
  deleteReservation
} = require('../controllers/reservationController');
const app = require('../server');

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

function getRouteStack(router, path, method) {
  const layer = router.stack.find(
    item => item.route && item.route.path === path && item.route.methods[method]
  );
  assert.ok(layer, `Expected ${method.toUpperCase()} ${path} route to exist`);
  return layer.route.stack
    .filter(entry => !entry.method || entry.method === method)
    .map(entry => entry.handle);
}

describe('Anvi Resource & Reservation Route Security', () => {
  test('resource GET routes remain public', () => {
    assert.equal(getRouteStack(resourceRoutes, '/', 'get').length, 1);
    assert.equal(getRouteStack(resourceRoutes, '/:id', 'get').length, 1);
  });

  test('resource mutation routes require authenticate and library_admin/admin role', async () => {
    const mutations = [
      ['/', 'post'],
      ['/:id', 'put'],
      ['/:id', 'patch'],
      ['/:id', 'delete']
    ];

    for (const [path, method] of mutations) {
      const stack = getRouteStack(resourceRoutes, path, method);
      assert.equal(stack[0], authenticate, `${method.toUpperCase()} ${path} must start with authenticate`);
      assert.ok(stack.length >= 3, `${method.toUpperCase()} ${path} must include requireRole middleware`);

      // Unauthenticated caller -> 401
      const unauthRes = createMockRes();
      let unauthNext = false;
      await stack[0]({ headers: {} }, unauthRes, () => {
        unauthNext = true;
      });
      assert.equal(unauthRes.statusCode, 401);
      assert.equal(unauthNext, false);

      // Student caller -> 403
      const studentRes = createMockRes();
      let studentNext = false;
      stack[1]({ user: { role: 'student' } }, studentRes, () => {
        studentNext = true;
      });
      assert.equal(studentRes.statusCode, 403);
      assert.equal(studentNext, false);

      // Faculty caller -> 403
      const facultyRes = createMockRes();
      let facultyNext = false;
      stack[1]({ user: { role: 'faculty' } }, facultyRes, () => {
        facultyNext = true;
      });
      assert.equal(facultyRes.statusCode, 403);
      assert.equal(facultyNext, false);

      // library_admin and admin -> allowed
      for (const allowedRole of ['library_admin', 'admin']) {
        const adminRes = createMockRes();
        let adminNext = false;
        stack[1]({ user: { role: allowedRole } }, adminRes, () => {
          adminNext = true;
        });
        assert.equal(adminNext, true, `Role ${allowedRole} should be allowed for ${method.toUpperCase()} ${path}`);
      }
    }
  });

  test('reservation router enforces authenticate middleware on all reservation routes', async () => {
    const authLayer = reservationRoutes.stack.find(item => !item.route && item.handle === authenticate);
    assert.ok(authLayer, 'reservationRoutes must mount router.use(authenticate)');

    const res = createMockRes();
    let nextCalled = false;
    await authLayer.handle({ headers: {} }, res, () => {
      nextCalled = true;
    });
    assert.equal(res.statusCode, 401);
    assert.equal(nextCalled, false);
  });

  test('createReservation enforces maximum 2 active reservations rule', async () => {
    const origFindResource = Resource.findOne;
    const origFindRes = Reservation.findOne;
    const origCountRes = Reservation.countDocuments;

    Resource.findOne = async () => ({
      _id: new mongoose.Types.ObjectId(),
      customId: 'RES001',
      name: 'Algorithms',
      availableQuantity: 3
    });
    Reservation.findOne = async () => null;
    Reservation.countDocuments = async () => 2;

    try {
      const res = createMockRes();
      await createReservation(
        {
          user: { _id: new mongoose.Types.ObjectId(), name: 'Anvi', role: 'student' },
          body: { resourceId: 'RES001' }
        },
        res,
        err => {
          throw err;
        }
      );
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /Maximum 2 active/i);
    } finally {
      Resource.findOne = origFindResource;
      Reservation.findOne = origFindRes;
      Reservation.countDocuments = origCountRes;
    }
  });

  test('createReservation prevents duplicate active reservation for the same resource', async () => {
    const origFindResource = Resource.findOne;
    const origFindRes = Reservation.findOne;

    Resource.findOne = async () => ({
      _id: new mongoose.Types.ObjectId(),
      customId: 'RES002',
      name: 'DBMS'
    });
    Reservation.findOne = async () => ({ _id: new mongoose.Types.ObjectId(), status: 'active' });

    try {
      const res = createMockRes();
      await createReservation(
        {
          user: { _id: new mongoose.Types.ObjectId(), name: 'Anvi', role: 'student' },
          body: { resourceId: 'RES002' }
        },
        res,
        err => {
          throw err;
        }
      );
      assert.equal(res.statusCode, 409);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /already have this resource reserved/i);
    } finally {
      Resource.findOne = origFindResource;
      Reservation.findOne = origFindRes;
    }
  });

  test('returnReservation blocks returning another user reservation', async () => {
    const origFindById = Reservation.findById;
    Reservation.findById = async () => ({
      _id: new mongoose.Types.ObjectId(),
      userId: String(new mongoose.Types.ObjectId()),
      status: 'active'
    });

    try {
      const res = createMockRes();
      await returnReservation(
        {
          params: { id: String(new mongoose.Types.ObjectId()) },
          user: { _id: new mongoose.Types.ObjectId(), role: 'student' }
        },
        res,
        err => {
          throw err;
        }
      );
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.success, false);
    } finally {
      Reservation.findById = origFindById;
    }
  });

  test('local server CORS allows http://localhost:5173 in non-production', async () => {
    const corsLayer = app._router.stack.find(layer => layer.name === 'corsMiddleware');
    assert.ok(corsLayer, 'Expected Express app to mount corsMiddleware');

    const headers = {};
    const req = {
      method: 'OPTIONS',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'POST'
      }
    };
    const res = {
      statusCode: 200,
      setHeader(name, value) {
        headers[name.toLowerCase()] = value;
      },
      getHeader(name) {
        return headers[name.toLowerCase()];
      },
      end() {}
    };

    await new Promise((resolve, reject) => {
      corsLayer.handle(req, res, err => (err ? reject(err) : resolve()));
      if (res.statusCode === 204) resolve();
    });

    assert.equal(headers['access-control-allow-origin'], 'http://localhost:5173');
  });

  test('getReservations restricts students to their own userId even when querying another userId', async () => {
    const origFind = Reservation.find;
    let capturedFilter = null;
    Reservation.find = filter => {
      capturedFilter = filter;
      return { sort: async () => [] };
    };

    const studentId = new mongoose.Types.ObjectId();
    try {
      const res = createMockRes();
      await getReservations(
        {
          user: { _id: studentId, role: 'student' },
          query: { userId: 'other-user-id', status: 'active' }
        },
        res,
        err => {
          throw err;
        }
      );
      assert.equal(res.statusCode, 200);
      assert.equal(capturedFilter.userId, String(studentId));
      assert.equal(capturedFilter.status, 'active');
    } finally {
      Reservation.find = origFind;
    }
  });

  test('createReservation blocks admin role from reserving resources (Expects 403)', async () => {
    const res = createMockRes();
    await createReservation(
      {
        user: { _id: new mongoose.Types.ObjectId(), name: 'Admin', role: 'library_admin' },
        body: { resourceId: 'RES001' }
      },
      res,
      err => {
        throw err;
      }
    );
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.success, false);
  });

  test('updateReservation cancels active reservation and restores inventory', async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const reservationId = new mongoose.Types.ObjectId();
    const resourceId = new mongoose.Types.ObjectId();

    const origFindById = Reservation.findById;
    const origResFindOneAndUpdate = Reservation.findOneAndUpdate;
    const origResourceFindById = Resource.findById;
    const origResourceFindOneAndUpdate = Resource.findOneAndUpdate;

    Reservation.findById = async () => ({
      _id: reservationId,
      userId: String(ownerId),
      resource: resourceId,
      resourceName: 'Algorithms',
      status: 'active'
    });
    Reservation.findOneAndUpdate = async () => ({
      _id: reservationId,
      userId: String(ownerId),
      resource: resourceId,
      resourceName: 'Algorithms',
      status: 'cancelled',
      returnedAt: null
    });
    Resource.findById = async () => ({
      _id: resourceId,
      totalQuantity: 5,
      availableQuantity: 4
    });
    let restoredInc = null;
    Resource.findOneAndUpdate = async (_filter, update) => {
      restoredInc = update;
      return { _id: resourceId, totalQuantity: 5, availableQuantity: 5 };
    };

    try {
      const res = createMockRes();
      await updateReservation(
        {
          params: { id: String(reservationId) },
          user: { _id: ownerId, role: 'student' },
          body: { status: 'cancelled' }
        },
        res,
        err => {
          throw err;
        }
      );
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'cancelled');
      assert.deepEqual(restoredInc.$inc, { availableQuantity: 1 });
    } finally {
      Reservation.findById = origFindById;
      Reservation.findOneAndUpdate = origResFindOneAndUpdate;
      Resource.findById = origResourceFindById;
      Resource.findOneAndUpdate = origResourceFindOneAndUpdate;
    }
  });

  test('deleteReservation rejects deleting an active reservation (Expects 409)', async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const origFindById = Reservation.findById;
    Reservation.findById = async () => ({
      _id: new mongoose.Types.ObjectId(),
      userId: String(ownerId),
      status: 'active'
    });

    try {
      const res = createMockRes();
      await deleteReservation(
        {
          params: { id: String(new mongoose.Types.ObjectId()) },
          user: { _id: ownerId, role: 'student' }
        },
        res,
        err => {
          throw err;
        }
      );
      assert.equal(res.statusCode, 409);
      assert.equal(res.body.success, false);
    } finally {
      Reservation.findById = origFindById;
    }
  });
});
