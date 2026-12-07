/**
 * SmartLib Shared API Client
 *
 * Stable exports for all feature API modules (authApi, resourcesApi, reservationsApi,
 * usersApi, examsApi, seatsApi):
 *   - get(path, options)
 *   - post(path, body, options)
 *   - put(path, body, options)
 *   - patch(path, body, options)
 *   - del(path, options)
 *   - request(path, options)
 *   - ApiError (Error subclass with .status, .message, .data)
 *   - API_BASE_URL
 *   - TOKEN_STORAGE_KEY ("smartlibToken")
 *   - setUnauthorizedHandler(handler)
 *
 * Automatically attaches `Authorization: Bearer <token>` from sessionStorage("smartlibToken"),
 * sends/parses JSON, normalizes errors to expose backend `message`, and clears token + notifies
 * AuthContext when an authenticated request receives HTTP 401.
 */

export const TOKEN_STORAGE_KEY = 'smartlibToken';
export const UNAUTHORIZED_EVENT = 'smartlib:unauthorized';

const rawBaseUrl =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
  'http://localhost:5000/api';

export const API_BASE_URL = String(rawBaseUrl).replace(/\/+$/, '');

let unauthorizedHandler = null;

/**
 * Registers a callback invoked when an authenticated request receives HTTP 401.
 * @param {Function|null} handler
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {number} status
   * @param {unknown} data
   */
  constructor(message, status = 0, data = null) {
    super(message || 'Request failed');
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function clearStoredToken() {
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

function buildUrl(path) {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

function notifyUnauthorized() {
  clearStoredToken();
  if (unauthorizedHandler) {
    unauthorizedHandler();
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
  }
}

/**
 * Performs a JSON HTTP request against the SmartLib backend.
 * @param {string} path Relative API path (e.g. '/auth/me')
 * @param {RequestInit & { body?: unknown }} [options]
 * @returns {Promise<any>}
 */
export async function request(path, options = {}) {
  const { headers: customHeaders = {}, body, ...rest } = options;
  const token = getStoredToken();

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...customHeaders,
  };

  if (token && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const fetchOptions = {
    ...rest,
    headers,
  };

  if (body !== undefined) {
    fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path), fetchOptions);
  } catch {
    throw new ApiError(
      `Unable to reach the SmartLib server at ${API_BASE_URL}. Please check your connection.`,
      0,
      null
    );
  }

  const contentType = response.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => '');
    data = text ? { message: text } : null;
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      notifyUnauthorized();
    }
    const message =
      (data && (data.message || data.error)) ||
      `Request failed with status ${response.status}.`;
    throw new ApiError(message, response.status, data);
  }

  return data;
}

export function get(path, options = {}) {
  return request(path, { ...options, method: 'GET' });
}

export function post(path, body, options = {}) {
  return request(path, { ...options, method: 'POST', body });
}

export function put(path, body, options = {}) {
  return request(path, { ...options, method: 'PUT', body });
}

export function patch(path, body, options = {}) {
  return request(path, { ...options, method: 'PATCH', body });
}

export function del(path, options = {}) {
  return request(path, { ...options, method: 'DELETE' });
}
