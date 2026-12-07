import { get, post, del } from './client';

/**
 * Fetch examination schedules with optional department, year, and search filters.
 *
 * @param {{ department?: string, year?: string, search?: string }} [filters]
 * @returns {Promise<{ success: boolean, count: number, data: Object[] }>}
 */
export function getExams({ department = '', year = '', search = '' } = {}) {
  const params = new URLSearchParams();

  if (department && String(department).trim()) {
    params.set('department', String(department).trim());
  }
  if (year && String(year).trim()) {
    params.set('year', String(year).trim());
  }
  if (search && String(search).trim()) {
    params.set('search', String(search).trim());
  }

  const query = params.toString();
  return get(`/exams${query ? `?${query}` : ''}`);
}

/**
 * Fetch examination schedules for a specific department, optionally filtered by academic year.
 *
 * @param {string} dept
 * @param {string} [year]
 * @returns {Promise<{ success: boolean, count: number, data: Object[] }>}
 */
export function getExamsByDepartment(dept, year = '') {
  const params = new URLSearchParams();

  if (year && String(year).trim()) {
    params.set('year', String(year).trim());
  }

  const query = params.toString();
  return get(`/exams/department/${encodeURIComponent(dept)}${query ? `?${query}` : ''}`);
}

/**
 * Schedule a new examination.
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

  return post('/exams', {
    name,
    department,
    year,
    startDate,
    endDate,
    time,
    venue,
    facultyName,
  });
}

/**
 * Delete an examination schedule by ID.
 *
 * @param {string} id
 * @returns {Promise<{ success: boolean, message?: string }>}
 */
export function deleteExam(id) {
  return del(`/exams/${encodeURIComponent(id)}`);
}
