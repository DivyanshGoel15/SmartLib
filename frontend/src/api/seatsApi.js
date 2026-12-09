import { get, post, put, del } from './client.js';

function getYearNumber(year) {
  if (typeof year === 'number') return year;
  const match = String(year || '').match(/\d+/);
  return match ? Number(match[0]) : 0;
}

export function computeQueuePriorityScore(year, hasExamSoon) {
  return (hasExamSoon ? 100 : 0) + getYearNumber(year) * 10;
}

/**
 * Fetch library seats, optionally filtered by department.
 * Uses centralised client.js with Bearer JWT attached automatically.
 *
 * @param {string} [department]
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Object[]>} Raw array of Seat objects
 */
export function getSeats(department = '', options = {}) {
  return get('/seats', {
    params: { department },
    signal: options?.signal,
  });
}

/**
 * Fetch library seats for a specific department.
 *
 * @param {string} dept
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Object[]>} Raw array of Seat objects
 */
export function getSeatsByDepartment(dept, options = {}) {
  return get(`/seats/${encodeURIComponent(String(dept || '').trim())}`, {
    signal: options?.signal,
  });
}

/**
 * Derive the live exam-priority waiting queue from GET /api/seats,
 * sorted by priorityScore descending and arrival time ascending.
 *
 * @param {string} [department]
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Object[]>}
 */
export async function getPriorityQueue(department = '', options = {}) {
  const seats = await getSeats(department, options);
  const list = Array.isArray(seats) ? seats : [];

  const entries = [];
  for (const seat of list) {
    const queue = Array.isArray(seat.waitingQueue) ? seat.waitingQueue : [];
    for (const item of queue) {
      const priorityScore =
        typeof item.priorityScore === 'number'
          ? item.priorityScore
          : computeQueuePriorityScore(item.year, Boolean(item.hasExamSoon));

      entries.push({
        ...item,
        priorityScore,
        seatCode: seat.seatCode,
        department: seat.department,
        seatStatus: seat.status,
        currentOccupant: seat.currentOccupant || null,
      });
    }
  }

  entries.sort((a, b) => {
    if (a.priorityScore !== b.priorityScore) {
      return b.priorityScore - a.priorityScore;
    }
    const timeA = a.joinedAt ? new Date(a.joinedAt).getTime() : 0;
    const timeB = b.joinedAt ? new Date(b.joinedAt).getTime() : 0;
    return timeA - timeB;
  });

  return entries.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}

/**
 * Occupy (book) an available seat for the authenticated student.
 *
 * @param {string} seatCode
 * @param {{ studentId?: string, studentName?: string }} [occupant]
 * @returns {Promise<{ message: string, seat: Object }>}
 */
export function occupySeat(seatCode, { studentId, studentName } = {}) {
  const body = {};
  if (typeof studentId === 'string' && studentId.trim()) {
    body.studentId = studentId.trim();
  }
  if (typeof studentName === 'string' && studentName.trim()) {
    body.studentName = studentName.trim();
  }

  return put(`/seats/${encodeURIComponent(String(seatCode || '').trim())}/occupy`, body);
}

/**
 * Alias for occupySeat.
 */
export const bookSeat = occupySeat;

/**
 * Release an occupied seat (and auto-assign to the highest-priority eligible
 * queued student if one is waiting).
 *
 * @param {string} seatCode
 * @returns {Promise<{ message: string, assignedStudent?: Object, seat: Object }>}
 */
export function releaseSeat(seatCode) {
  return put(`/seats/${encodeURIComponent(String(seatCode || '').trim())}/release`);
}

/**
 * Trigger priority auto-allocation for an occupied seat with queued students.
 * Uses PUT /api/seats/:seatCode/release which atomically hands off the seat
 * to the highest-priority eligible student in the waiting queue.
 *
 * @param {string} seatCode
 * @returns {Promise<{ message: string, assignedStudent?: Object, seat: Object }>}
 */
export function autoAllocateSeat(seatCode) {
  return releaseSeat(seatCode);
}

/**
 * Add the authenticated student to an occupied seat's priority waiting queue.
 *
 * @param {string} seatCode
 * @param {{
 *   studentId?: string,
 *   studentName?: string,
 *   year?: string,
 *   hasExamSoon?: boolean
 * }} [entry]
 * @returns {Promise<{ message: string, seat: Object }>}
 */
export function joinSeatQueue(seatCode, { studentId, studentName, year, hasExamSoon } = {}) {
  const body = {};
  if (typeof studentId === 'string' && studentId.trim()) {
    body.studentId = studentId.trim();
  }
  if (typeof studentName === 'string' && studentName.trim()) {
    body.studentName = studentName.trim();
  }
  if (typeof year === 'string' && year.trim()) {
    body.year = year.trim();
  }
  if (typeof hasExamSoon === 'boolean') {
    body.hasExamSoon = hasExamSoon;
  }

  return post(`/seats/${encodeURIComponent(String(seatCode || '').trim())}/queue`, body);
}

/**
 * Remove a student from an occupied seat's waiting queue.
 *
 * @param {string} seatCode
 * @param {string} studentId
 * @returns {Promise<{ message: string, seat: Object }>}
 */
export function leaveSeatQueue(seatCode, studentId) {
  return del(
    `/seats/${encodeURIComponent(String(seatCode || '').trim())}/queue/${encodeURIComponent(
      String(studentId || '').trim()
    )}`
  );
}
