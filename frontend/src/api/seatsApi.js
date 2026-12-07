import { get, post, put, del } from './client';

/**
 * Fetch library seats, optionally filtered by department.
 *
 * @param {string} [department]
 * @returns {Promise<Object[]>} Raw array of Seat objects
 */
export function getSeats(department = '') {
  const params = new URLSearchParams();

  if (department && String(department).trim()) {
    params.set('department', String(department).trim());
  }

  const query = params.toString();
  return get(`/seats${query ? `?${query}` : ''}`);
}

/**
 * Fetch library seats for a specific department.
 *
 * @param {string} dept
 * @returns {Promise<Object[]>} Raw array of Seat objects
 */
export function getSeatsByDepartment(dept) {
  return get(`/seats/${encodeURIComponent(dept)}`);
}

/**
 * Occupy an available seat for a student.
 *
 * @param {string} seatCode
 * @param {{ studentId?: string, studentName?: string }} [occupant]
 * @returns {Promise<{ message: string, seat: Object }>}
 */
export function occupySeat(seatCode, { studentId, studentName } = {}) {
  return put(`/seats/${encodeURIComponent(seatCode)}/occupy`, {
    studentId,
    studentName,
  });
}

/**
 * Release an occupied seat (and assign to the next eligible queued student if any).
 *
 * @param {string} seatCode
 * @returns {Promise<{ message: string, assignedStudent?: Object, seat: Object }>}
 */
export function releaseSeat(seatCode) {
  return put(`/seats/${encodeURIComponent(seatCode)}/release`);
}

/**
 * Add a student to an occupied seat's priority waiting queue.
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
  return post(`/seats/${encodeURIComponent(seatCode)}/queue`, {
    studentId,
    studentName,
    year,
    hasExamSoon,
  });
}

/**
 * Remove a student from an occupied seat's waiting queue.
 *
 * @param {string} seatCode
 * @param {string} studentId
 * @returns {Promise<{ message: string, seat: Object }>}
 */
export function leaveSeatQueue(seatCode, studentId) {
  return del(`/seats/${encodeURIComponent(seatCode)}/queue/${encodeURIComponent(studentId)}`);
}
