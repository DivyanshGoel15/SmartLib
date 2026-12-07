import { get, post, del } from './client';

/**
 * Fetch student accounts with optional department and search filters.
 * Relies on the Bearer JWT attached automatically by client.js.
 *
 * @param {{ department?: string, search?: string }} [filters]
 * @returns {Promise<{ success: boolean, count: number, data: Object[] }>}
 */
export function getStudents({ department = '', search = '' } = {}) {
  const params = new URLSearchParams();

  if (department && String(department).trim()) {
    params.set('department', String(department).trim());
  }
  if (search && String(search).trim()) {
    params.set('search', String(search).trim());
  }

  const query = params.toString();
  return get(`/users/students${query ? `?${query}` : ''}`);
}

/**
 * Create a new student account (admin-only, authenticated via Bearer JWT).
 *
 * @param {{
 *   name: string,
 *   studentId: string,
 *   email: string,
 *   department: string,
 *   year?: string,
 *   password: string
 * }} payload
 * @returns {Promise<{ success: boolean, message?: string, data: Object }>}
 */
export function createStudent(payload = {}) {
  const { name, studentId, email, department, year, password } = payload;

  return post('/users/students', {
    name,
    studentId,
    email,
    department,
    year,
    password,
  });
}

/**
 * Delete a student/user account by ID (admin-only, authenticated via Bearer JWT).
 *
 * @param {string} id
 * @returns {Promise<{ success: boolean, message?: string }>}
 */
export function deleteStudent(id) {
  return del(`/users/${encodeURIComponent(id)}`);
}
