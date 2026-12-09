import { get, post, del } from './client.js';

/**
 * Fetch examination schedules with optional department, year, and search filters.
 * Uses centralised client.js with Bearer JWT attached automatically.
 *
 * @param {{ department?: string, year?: string, search?: string, signal?: AbortSignal }} [filters]
 * @returns {Promise<{ success: boolean, count: number, data: Object[] }>}
 */
export function getExams({ department = '', year = '', search = '', signal } = {}) {
  return get('/exams', {
    params: { department, year, search },
    signal,
  });
}

/**
 * Fetch examination schedules for a specific department, optionally filtered by academic year.
 *
 * @param {string} dept
 * @param {string} [year]
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ success: boolean, count: number, data: Object[] }>}
 */
export function getExamsByDepartment(dept, year = '', options = {}) {
  return get(`/exams/department/${encodeURIComponent(String(dept || '').trim())}`, {
    params: { year },
    signal: options?.signal,
  });
}

/**
 * Schedule a new examination. Omits blank optional fields so backend defaults apply cleanly.
 *
 * @param {{
 *   name: string,
 *   department: string,
 *   year?: string,
 *   startDate: string,
 *   endDate?: string,
 *   time?: string,
 *   venue?: string,
 *   facultyName?: string
 * }} payload
 * @returns {Promise<{ success: boolean, message?: string, data: Object }>}
 */
export function createExam(payload = {}) {
  const { name, department, year, startDate, endDate, time, venue, facultyName } = payload;

  const body = {
    name: typeof name === 'string' ? name.trim() : name,
    department: typeof department === 'string' ? department.trim() : department,
    startDate: typeof startDate === 'string' ? startDate.trim() : startDate,
  };

  if (typeof endDate === 'string' && endDate.trim() !== '') {
    body.endDate = endDate.trim();
  }
  if (typeof year === 'string' && year.trim() !== '') {
    body.year = year.trim();
  }
  if (typeof time === 'string' && time.trim() !== '') {
    body.time = time.trim();
  }
  if (typeof venue === 'string' && venue.trim() !== '') {
    body.venue = venue.trim();
  }
  if (typeof facultyName === 'string' && facultyName.trim() !== '') {
    body.facultyName = facultyName.trim();
  }

  return post('/exams', body);
}

/**
 * Delete an examination schedule by ID.
 *
 * @param {string} id
 * @returns {Promise<{ success: boolean, message?: string, data?: Object }>}
 */
export function deleteExam(id) {
  return del(`/exams/${encodeURIComponent(String(id || '').trim())}`);
}
