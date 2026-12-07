import { get, post } from './client';

/**
 * Authenticate an existing user.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ success: boolean, token: string, user: Object, message?: string }>}
 */
export function login(credentials) {
  return post('/auth/login', credentials);
}

/**
 * Register a new student or faculty account.
 * @param {{
 *   name: string,
 *   email: string,
 *   password: string,
 *   role: 'student' | 'faculty',
 *   department: string,
 *   year?: string,
 *   studentId?: string,
 *   rollNumber?: string
 * }} payload
 * @returns {Promise<{ success: boolean, token: string, user: Object, message?: string }>}
 */
export function register(payload) {
  return post('/auth/register', payload);
}

/**
 * Fetch the currently authenticated user's profile.
 * @returns {Promise<{ success: boolean, user: Object }>}
 */
export function getMe() {
  return get('/auth/me');
}
