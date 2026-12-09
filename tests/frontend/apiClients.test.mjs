import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const frontendRoot = path.join(repoRoot, 'frontend');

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

describe('Frontend API Clients & Security', () => {
  test('all feature API modules serialize filters via shared client and attach Bearer JWT', async () => {
    const calls = [];
    const origFetch = globalThis.fetch;
    const origSessionStorage = globalThis.sessionStorage;

    globalThis.sessionStorage = createStorageMock({ smartlibToken: 'shared-jwt-token' });
    globalThis.fetch = async (url, init) => {
      calls.push({ url, method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : null });
      return new Response(JSON.stringify({ success: true, data: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };

    try {
      const examsApi = await import('../../frontend/src/api/examsApi.js');
      const seatsApi = await import('../../frontend/src/api/seatsApi.js');
      const usersApi = await import('../../frontend/src/api/usersApi.js');
      const resourcesApi = await import('../../frontend/src/api/resourcesApi.js');
      const reservationsApi = await import('../../frontend/src/api/reservationsApi.js');

      await examsApi.getExams({ department: 'CSE', year: '2nd Year', search: 'DBMS' });
      assert.equal(calls[0].url, 'http://localhost:5000/api/exams?department=CSE&year=2nd+Year&search=DBMS');
      assert.equal(calls[0].headers.Authorization, 'Bearer shared-jwt-token');

      await examsApi.getExamsByDepartment('AI & ML', '3rd Year');
      assert.equal(calls[1].url, 'http://localhost:5000/api/exams/department/AI%20%26%20ML?year=3rd+Year');

      await seatsApi.getSeats('ECE');
      assert.equal(calls[2].url, 'http://localhost:5000/api/seats?department=ECE');

      await usersApi.getStudents({ department: 'CSE', search: 'Anvi' });
      assert.equal(calls[3].url, 'http://localhost:5000/api/users/students?department=CSE&search=Anvi');

      await resourcesApi.getResources({ type: 'Equipment', department: 'CSE', search: 'Laptop' });
      assert.equal(calls[4].url, 'http://localhost:5000/api/resources?type=Equipment&department=CSE&search=Laptop');

      await reservationsApi.cancelReservation('RSV001');
      assert.equal(calls[5].url, 'http://localhost:5000/api/reservations/RSV001');
      assert.equal(calls[5].method, 'PATCH');
      assert.deepEqual(calls[5].body, { status: 'cancelled' });
    } finally {
      globalThis.fetch = origFetch;
      globalThis.sessionStorage = origSessionStorage;
    }
  });

  test('examsApi and usersApi omit blank optional fields and send Bearer JWT', async () => {
    const calls = [];
    const origFetch = globalThis.fetch;
    const origSessionStorage = globalThis.sessionStorage;

    globalThis.sessionStorage = createStorageMock({ smartlibToken: 'staff-jwt-token' });
    globalThis.fetch = async (url, init) => {
      calls.push({ url, method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : null });
      return new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };

    try {
      const examsApi = await import('../../frontend/src/api/examsApi.js');
      const usersApi = await import('../../frontend/src/api/usersApi.js');

      await examsApi.createExam({
        name: '  DBMS Midterm ',
        department: ' CSE ',
        year: '   ',
        startDate: ' 2026-12-15 ',
        endDate: '',
        time: '  ',
        venue: ' Hall 101 ',
        facultyName: ''
      });
      assert.equal(calls[0].url, 'http://localhost:5000/api/exams');
      assert.equal(calls[0].method, 'POST');
      assert.equal(calls[0].headers.Authorization, 'Bearer staff-jwt-token');
      assert.deepEqual(calls[0].body, {
        name: 'DBMS Midterm',
        department: 'CSE',
        startDate: '2026-12-15',
        venue: 'Hall 101'
      });

      await examsApi.deleteExam('EXAM001');
      assert.equal(calls[1].url, 'http://localhost:5000/api/exams/EXAM001');
      assert.equal(calls[1].method, 'DELETE');

      await usersApi.createStudent({
        name: ' Priya Nair ',
        studentId: ' STU2026 ',
        email: ' PRIYA@UNIVERSITY.EDU ',
        department: ' ECE ',
        year: ' ',
        password: 'Password1!'
      });
      assert.equal(calls[2].url, 'http://localhost:5000/api/users/students');
      assert.equal(calls[2].method, 'POST');
      assert.deepEqual(calls[2].body, {
        name: 'Priya Nair',
        studentId: 'STU2026',
        email: 'priya@university.edu',
        department: 'ECE',
        password: 'Password1!'
      });

      await usersApi.deleteStudent('STU2026');
      assert.equal(calls[3].url, 'http://localhost:5000/api/users/STU2026');
      assert.equal(calls[3].method, 'DELETE');
    } finally {
      globalThis.fetch = origFetch;
      globalThis.sessionStorage = origSessionStorage;
    }
  });

  test('seatsApi handles booking, release/auto-allocate, queue join/leave, and priority ranking', async () => {
    const calls = [];
    const origFetch = globalThis.fetch;
    const origSessionStorage = globalThis.sessionStorage;

    globalThis.sessionStorage = createStorageMock({ smartlibToken: 'seat-jwt-token' });
    globalThis.fetch = async (url, init) => {
      calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
      if (init.method === 'GET') {
        return new Response(
          JSON.stringify([
            {
              seatCode: 'CSE-S01',
              department: 'CSE',
              status: 'occupied',
              waitingQueue: [
                { studentId: 'S1', studentName: 'Junior', year: '1st Year', hasExamSoon: false, priorityScore: 10, joinedAt: '2026-12-09T10:00:00Z' },
                { studentId: 'S2', studentName: 'Senior Exam', year: '4th Year', hasExamSoon: true, priorityScore: 140, joinedAt: '2026-12-09T10:05:00Z' }
              ]
            }
          ]),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: true, message: 'OK' }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };

    try {
      const seatsApi = await import('../../frontend/src/api/seatsApi.js');

      assert.equal(seatsApi.computeQueuePriorityScore('4th Year', true), 140);
      assert.equal(seatsApi.computeQueuePriorityScore('2nd Year', false), 20);

      const queue = await seatsApi.getPriorityQueue('CSE');
      assert.equal(queue.length, 2);
      assert.equal(queue[0].studentName, 'Senior Exam');
      assert.equal(queue[0].rank, 1);
      assert.equal(queue[1].rank, 2);

      await seatsApi.bookSeat('CSE-S02', { studentId: 'S3', studentName: 'Aarav' });
      assert.equal(calls[1].url, 'http://localhost:5000/api/seats/CSE-S02/occupy');
      assert.equal(calls[1].method, 'PUT');

      await seatsApi.autoAllocateSeat('CSE-S01');
      assert.equal(calls[2].url, 'http://localhost:5000/api/seats/CSE-S01/release');
      assert.equal(calls[2].method, 'PUT');

      await seatsApi.joinSeatQueue('CSE-S01', { year: '3rd Year', hasExamSoon: true });
      assert.equal(calls[3].url, 'http://localhost:5000/api/seats/CSE-S01/queue');
      assert.equal(calls[3].method, 'POST');

      await seatsApi.leaveSeatQueue('CSE-S01', 'S2');
      assert.equal(calls[4].url, 'http://localhost:5000/api/seats/CSE-S01/queue/S2');
      assert.equal(calls[4].method, 'DELETE');
    } finally {
      globalThis.fetch = origFetch;
      globalThis.sessionStorage = origSessionStorage;
    }
  });

  test('client clears smartlibToken on 401 and surfaces network errors as ApiError status 0', async () => {
    const origFetch = globalThis.fetch;
    const origSessionStorage = globalThis.sessionStorage;

    const storage = createStorageMock({ smartlibToken: 'expired-jwt' });
    globalThis.sessionStorage = storage;

    try {
      const { apiClient, ApiError, setUnauthorizedHandler } = await import('../../frontend/src/api/client.js');

      let unauthorizedCalled = false;
      setUnauthorizedHandler(() => {
        unauthorizedCalled = true;
      });

      globalThis.fetch = async () =>
        new Response(JSON.stringify({ success: false, message: 'Token expired' }), {
          status: 401,
          headers: { 'content-type': 'application/json' }
        });

      await assert.rejects(
        () => apiClient.get('/reservations'),
        err => err instanceof ApiError && err.status === 401
      );
      assert.equal(unauthorizedCalled, true);
      assert.equal(storage.getItem('smartlibToken'), null);

      setUnauthorizedHandler(null);
      globalThis.fetch = async () => {
        throw new Error('ECONNREFUSED');
      };

      await assert.rejects(
        () => apiClient.get('/resources'),
        err => err instanceof ApiError && err.status === 0
      );
    } finally {
      globalThis.fetch = origFetch;
      globalThis.sessionStorage = origSessionStorage;
    }
  });

  test('frontend never embeds backend secrets or legacy admin headers', () => {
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
          `Forbidden secret/header "${token}" found in ${path.relative(frontendRoot, filePath)}`
        );
      }
    }
  });
});
