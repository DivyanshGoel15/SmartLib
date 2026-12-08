const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { requireBackendModule, injectRequest } = require('../helpers/expressTestClient.cjs');
const mongoose = requireBackendModule('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'smartlib-e2e-test-secret-key-at-least-32-bytes';

const app = require('../../backend/server');
const { signToken } = require('../../backend/utils/authTokens');
const User = require('../../backend/models/User');
const Resource = require('../../backend/models/Resource');
const Reservation = require('../../backend/models/Reservation');
const Exam = require('../../backend/models/Exam');
const Seat = require('../../backend/models/Seat');

let readyStateDescriptor;
const restores = [];

function stubMethod(obj, key, impl) {
  const original = obj[key];
  obj[key] = impl;
  restores.push(() => {
    obj[key] = original;
  });
}

describe('E2E: SmartLib End-to-End HTTP User Journeys', () => {
  const studentId = new mongoose.Types.ObjectId();
  const secondStudentId = new mongoose.Types.ObjectId();
  const facultyId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  const users = [
    {
      _id: studentId,
      name: 'Anvi Student',
      email: 'anvi@university.edu',
      role: 'student',
      department: 'CSE',
      year: '3rd Year',
      studentId: 'STU001',
      toJSON() {
        return { id: String(this._id), name: this.name, email: this.email, role: this.role, department: this.department, year: this.year };
      }
    },
    {
      _id: secondStudentId,
      name: 'Riya Senior',
      email: 'riya@university.edu',
      role: 'student',
      department: 'CSE',
      year: '4th Year',
      studentId: 'STU002',
      toJSON() {
        return { id: String(this._id), name: this.name, email: this.email, role: this.role, department: this.department, year: this.year };
      }
    },
    {
      _id: facultyId,
      name: 'Dr. Meera',
      email: 'meera@university.edu',
      role: 'faculty',
      department: 'CSE',
      toJSON() {
        return { id: String(this._id), name: this.name, email: this.email, role: this.role, department: this.department };
      }
    },
    {
      _id: adminId,
      name: 'Library Admin',
      email: 'admin@university.edu',
      role: 'library_admin',
      department: 'Administration',
      toJSON() {
        return { id: String(this._id), name: this.name, email: this.email, role: this.role, department: this.department };
      }
    }
  ];

  const resources = [
    { _id: new mongoose.Types.ObjectId(), customId: 'RES001', name: 'Algorithms', type: 'Book', department: 'CSE', totalQuantity: 2, availableQuantity: 2 },
    { _id: new mongoose.Types.ObjectId(), customId: 'RES002', name: 'DBMS', type: 'Book', department: 'CSE', totalQuantity: 1, availableQuantity: 1 },
    { _id: new mongoose.Types.ObjectId(), customId: 'RES003', name: 'Oscilloscope', type: 'Equipment', department: 'ECE', totalQuantity: 1, availableQuantity: 1 }
  ];

  const reservations = [];
  const exams = [];
  const seats = [
    {
      _id: new mongoose.Types.ObjectId(),
      seatCode: 'CSE-S01',
      department: 'CSE',
      status: 'available',
      currentOccupant: {},
      waitingQueue: [],
      __v: 0
    }
  ];

  const studentToken = signToken({ id: String(studentId), role: 'student', email: 'anvi@university.edu', name: 'Anvi Student', department: 'CSE' });
  const secondStudentToken = signToken({ id: String(secondStudentId), role: 'student', email: 'riya@university.edu', name: 'Riya Senior', department: 'CSE' });
  const facultyToken = signToken({ id: String(facultyId), role: 'faculty', email: 'meera@university.edu', name: 'Dr. Meera', department: 'CSE' });
  const adminToken = signToken({ id: String(adminId), role: 'library_admin', email: 'admin@university.edu', name: 'Library Admin', department: 'Administration' });

  before(() => {
    readyStateDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    stubMethod(User, 'findById', async id => users.find(u => String(u._id) === String(id)) || null);
    stubMethod(User, 'findOne', async query => users.find(u => u.studentId === query.studentId) || null);

    stubMethod(Resource, 'countDocuments', async () => resources.length);
    stubMethod(Resource, 'find', filter => {
      const matched = resources.filter(r => {
        if (filter.type && r.type !== filter.type) return false;
        if (filter.department && r.department !== filter.department) return false;
        return true;
      });
      return { sort: async () => matched };
    });
    stubMethod(Resource, 'findById', async id => resources.find(r => String(r._id) === String(id)) || null);
    stubMethod(Resource, 'findOne', async query => resources.find(r => r.customId === query.customId) || null);
    stubMethod(Resource.prototype, 'save', async function () {
      const created = {
        _id: new mongoose.Types.ObjectId(),
        customId: this.customId || `RES${resources.length + 10}`,
        name: this.name,
        type: this.type,
        department: this.department,
        totalQuantity: this.totalQuantity,
        availableQuantity: this.availableQuantity
      };
      resources.push(created);
      return created;
    });
    stubMethod(Resource, 'findOneAndUpdate', async (filter, update) => {
      const target = resources.find(r => String(r._id) === String(filter._id));
      if (!target) return null;
      if (filter.availableQuantity?.$gt !== undefined && !(target.availableQuantity > filter.availableQuantity.$gt)) return null;
      if (filter.availableQuantity?.$lt !== undefined && !(target.availableQuantity < target.totalQuantity)) return null;
      if (update.$inc?.availableQuantity) target.availableQuantity += update.$inc.availableQuantity;
      if (update.$set) Object.assign(target, update.$set);
      return target;
    });
    stubMethod(Resource, 'findByIdAndDelete', async id => {
      const idx = resources.findIndex(r => String(r._id) === String(id));
      if (idx === -1) return null;
      return resources.splice(idx, 1)[0];
    });

    stubMethod(Reservation, 'find', filter => {
      const matched = reservations.filter(r => {
        if (filter.userId && r.userId !== filter.userId) return false;
        if (filter.status && r.status !== filter.status) return false;
        return true;
      });
      return { sort: async () => matched };
    });
    stubMethod(Reservation, 'findById', async id => reservations.find(r => String(r._id) === String(id)) || null);
    stubMethod(Reservation, 'findOne', async query =>
      reservations.find(r =>
        (!query.customId || r.customId === query.customId) &&
        (!query.userId || r.userId === query.userId) &&
        (!query.resourceId || r.resourceId === query.resourceId) &&
        (!query.status || r.status === query.status)
      ) || null
    );
    stubMethod(Reservation, 'countDocuments', async query =>
      reservations.filter(r =>
        (!query.userId || r.userId === query.userId) &&
        (!query.status || r.status === query.status)
      ).length
    );
    stubMethod(Reservation, 'exists', async query =>
      reservations.some(r =>
        (!query.status || r.status === query.status) &&
        (!query.$or || query.$or.some(cond =>
          (cond.resource && String(r.resource) === String(cond.resource)) ||
          (cond.resourceId && r.resourceId === cond.resourceId)
        ))
      )
    );
    stubMethod(Reservation.prototype, 'save', async function () {
      const doc = {
        _id: new mongoose.Types.ObjectId(),
        customId: this.customId || `RSV${reservations.length + 100}`,
        resourceId: this.resourceId,
        resource: this.resource,
        resourceName: this.resourceName,
        userId: this.userId,
        userName: this.userName,
        userRole: this.userRole,
        status: 'active',
        reservedAt: new Date(),
        returnedAt: null
      };
      reservations.push(doc);
      return doc;
    });
    stubMethod(Reservation, 'findOneAndUpdate', async (filter, update) => {
      const target = reservations.find(r => String(r._id) === String(filter._id) && (!filter.status || r.status === filter.status));
      if (!target) return null;
      if (update.$set) Object.assign(target, update.$set);
      return target;
    });
    stubMethod(Reservation, 'deleteOne', async query => {
      const idx = reservations.findIndex(r => String(r._id) === String(query._id));
      if (idx === -1) return { deletedCount: 0 };
      reservations.splice(idx, 1);
      return { deletedCount: 1 };
    });

    stubMethod(Exam, 'create', async payload => {
      const doc = { _id: new mongoose.Types.ObjectId(), ...payload };
      exams.push(doc);
      return doc;
    });
    stubMethod(Exam, 'exists', async query =>
      exams.some(e => e.department === query.department)
    );

    stubMethod(Seat, 'find', () => ({ sort: async () => seats }));
    stubMethod(Seat, 'exists', async query =>
      seats.some(s =>
        (!query.status || s.status === query.status) &&
        (!query['currentOccupant.studentId'] || s.currentOccupant?.studentId === query['currentOccupant.studentId'])
      )
    );
    stubMethod(Seat, 'findOne', async query =>
      seats.find(s => s.seatCode === query.seatCode && (!query.status || s.status === query.status)) || null
    );
    stubMethod(Seat, 'findOneAndUpdate', async (filter, update) => {
      const seat = seats.find(s => s.seatCode === filter.seatCode || (filter._id && String(s._id) === String(filter._id)));
      if (!seat) return null;
      if (filter.status && seat.status !== filter.status) return null;
      if (update.$set) Object.assign(seat, update.$set);
      if (update.$push?.waitingQueue?.$each) {
        seat.waitingQueue.push(...update.$push.waitingQueue.$each);
        seat.waitingQueue.sort((a, b) => b.priorityScore - a.priorityScore || new Date(a.joinedAt) - new Date(b.joinedAt));
      }
      if (update.$pull?.waitingQueue?.studentId) {
        seat.waitingQueue = seat.waitingQueue.filter(q => q.studentId !== update.$pull.waitingQueue.studentId);
      }
      if (update.$inc?.__v) seat.__v += update.$inc.__v;
      return seat;
    });
    stubMethod(Seat, 'updateMany', async () => ({ modifiedCount: 0 }));
  });

  after(() => {
    while (restores.length) {
      restores.pop()();
    }
    if (readyStateDescriptor) {
      Object.defineProperty(mongoose.connection, 'readyState', readyStateDescriptor);
    }
  });

  test('1. Resource discovery -> reservation -> duplicate & limit rules -> return -> delete history', async () => {
    const listRes = await injectRequest(app, { method: 'GET', url: '/api/resources?type=Book' });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.json.count, 2);

    const detailRes = await injectRequest(app, { method: 'GET', url: '/api/resources/RES001' });
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.json.data.name, 'Algorithms');

    // Reserve RES001 (1/2 active)
    const rsv1 = await injectRequest(app, {
      method: 'POST',
      url: '/api/reservations',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { resourceId: 'RES001', userId: 'forged-id', userRole: 'admin' }
    });
    assert.equal(rsv1.status, 201);
    assert.equal(rsv1.json.data.userId, String(studentId));
    assert.equal(resources[0].availableQuantity, 1);

    // Duplicate RES001 -> 409 Conflict
    const dupRes = await injectRequest(app, {
      method: 'POST',
      url: '/api/reservations',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { resourceId: 'RES001' }
    });
    assert.equal(dupRes.status, 409);

    // Reserve RES002 (2/2 active)
    const rsv2 = await injectRequest(app, {
      method: 'POST',
      url: '/api/reservations',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { resourceId: 'RES002' }
    });
    assert.equal(rsv2.status, 201);

    // 3rd reservation RES003 -> 400 Maximum 2 active
    const rsv3 = await injectRequest(app, {
      method: 'POST',
      url: '/api/reservations',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { resourceId: 'RES003' }
    });
    assert.equal(rsv3.status, 400);

    // Return RES001 -> restores inventory
    const retRes = await injectRequest(app, {
      method: 'POST',
      url: `/api/reservations/${rsv1.json.data.customId}/return`,
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(retRes.status, 200);
    assert.equal(resources[0].availableQuantity, 2);

    // Delete returned record
    const delRes = await injectRequest(app, {
      method: 'DELETE',
      url: `/api/reservations/${rsv1.json.data.customId}`,
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(delRes.status, 200);
  });

  test('2. Admin resource CRUD enforces role permissions and active-reservation deletion lock', async () => {
    const forbiddenRes = await injectRequest(app, {
      method: 'POST',
      url: '/api/resources',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { name: 'Unauthorized Book', type: 'Book', department: 'CSE', totalQuantity: 1 }
    });
    assert.equal(forbiddenRes.status, 403);

    const createRes = await injectRequest(app, {
      method: 'POST',
      url: '/api/resources',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { customId: 'RES099', name: 'Compilers', type: 'Book', department: 'CSE', totalQuantity: 3 }
    });
    assert.equal(createRes.status, 201);

    const blockedDel = await injectRequest(app, {
      method: 'DELETE',
      url: '/api/resources/RES002',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(blockedDel.status, 409);

    const okDel = await injectRequest(app, {
      method: 'DELETE',
      url: '/api/resources/RES099',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(okDel.status, 200);
  });

  test('3. Faculty exam scheduling + seat occupancy & exam-prioritized queue handoff', async () => {
    const examRes = await injectRequest(app, {
      method: 'POST',
      url: '/api/exams',
      headers: { Authorization: `Bearer ${facultyToken}` },
      body: { name: 'OS Midterm', department: 'CSE', year: '4th Year', startDate: '2026-12-10' }
    });
    assert.equal(examRes.status, 201);

    const crossDeptExam = await injectRequest(app, {
      method: 'POST',
      url: '/api/exams',
      headers: { Authorization: `Bearer ${facultyToken}` },
      body: { name: 'VLSI', department: 'ECE', startDate: '2026-12-10' }
    });
    assert.equal(crossDeptExam.status, 403);

    const occRes = await injectRequest(app, {
      method: 'PUT',
      url: '/api/seats/CSE-S01/occupy',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {}
    });
    assert.equal(occRes.status, 200);

    const queueRes = await injectRequest(app, {
      method: 'POST',
      url: '/api/seats/CSE-S01/queue',
      headers: { Authorization: `Bearer ${secondStudentToken}` },
      body: {}
    });
    assert.equal(queueRes.status, 201);
    assert.equal(queueRes.json.seat.waitingQueue[0].priorityScore, 140);

    const relRes = await injectRequest(app, {
      method: 'PUT',
      url: '/api/seats/CSE-S01/release',
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(relRes.status, 200);
    assert.equal(relRes.json.assignedStudent.studentName, 'Riya Senior');
  });
});
