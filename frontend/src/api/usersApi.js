import { get, post, del } from './client.js';

/**
 * Fetch student accounts with optional department and search filters.
 * Authentication relies strictly on the Bearer JWT attached by client.js.
 *
 * @param {{ department?: string, search?: string, signal?: AbortSignal }} [filters]
 * @returns {Promise<{ success: boolean, count: number, data: Object[] }>}
 */
export function getStudents({ department = '', search = '', signal } = {}) {
  return get('/users/students', {
    params: { department, search },
    signal,
  });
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

  const body = {
    name: typeof name === 'string' ? name.trim() : name,
    studentId: typeof studentId === 'string' ? studentId.trim() : studentId,
    email: typeof email === 'string' ? email.trim().toLowerCase() : email,
    department: typeof department === 'string' ? department.trim() : department,
    password,
  };

  if (typeof year === 'string' && year.trim() !== '') {
    body.year = year.trim();
  }

  return post('/users/students', body);
}

/**
 * Delete a student account by ID (admin-only, authenticated via Bearer JWT).
 *
 * @param {string} id
 * @returns {Promise<{ success: boolean, message?: string, data?: Object }>}
 */
export function deleteStudent(id) {
  return del(`/users/${encodeURIComponent(String(id || '').trim())}`);
}
