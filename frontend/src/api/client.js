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
 *   - apiClient (named & default export with get/post/put/patch/del/delete/request)
 *   - ApiError (Error subclass with .status, .message, .data)
 *   - API_BASE_URL
 *   - TOKEN_STORAGE_KEY ("smartlibToken")
 *   - setUnauthorizedHandler(handler)
 *
 * Automatically attaches `Authorization: Bearer <token>` from sessionStorage("smartlibToken"),
 * serializes `options.params` query parameters, sends/parses JSON, normalizes errors to expose
 * backend `message`, and clears token + notifies AuthContext when an authenticated request
 * receives HTTP 401.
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
   * @param {number | { status?: number, data?: unknown }} statusOrOptions
   * @param {unknown} data
   */
  constructor(message, statusOrOptions = 0, data = null) {
    super(message || 'Request failed');
    this.name = 'ApiError';
    if (statusOrOptions && typeof statusOrOptions === 'object') {
      this.status = statusOrOptions.status ?? 0;
      this.data = statusOrOptions.data ?? null;
    } else {
      this.status = statusOrOptions;
      this.data = data;
    }
  }
}

function getStoredToken() {
  if (typeof sessionStorage === 'undefined') {
    return null;
  }
  try {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    return token ? token.trim() : null;
  } catch {
    return null;
  }
}

function clearStoredToken() {
  if (typeof sessionStorage === 'undefined') {
    return;
  }
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function buildQueryString(params = {}) {
  if (!params || typeof params !== 'object') {
    return '';
  }
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim());
    }
  });
  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

function buildUrl(path, params) {
  const query = buildQueryString(params);
  if (/^https?:\/\//i.test(path)) {
    return `${path}${query}`;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}${query}`;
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
 * @param {RequestInit & { body?: unknown, params?: Record<string, unknown> }} [options]
 * @returns {Promise<any>}
 */
export async function request(path, options = {}) {
  const { headers: customHeaders = {}, body, params, ...rest } = options;
  const token = getStoredToken();

  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  };

  if (body !== undefined && !(typeof FormData !== 'undefined' && body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  } else if (body === undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const fetchOptions = {
    ...rest,
    headers,
  };

  if (body !== undefined) {
    fetchOptions.body =
      (typeof FormData !== 'undefined' && body instanceof FormData) || typeof body === 'string'
        ? body
        : JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path, params), fetchOptions);
  } catch {
    throw new ApiError(
      `Unable to reach the SmartLib server at ${API_BASE_URL}. Please check your connection.`,
      0,
      null
    );
  }

  const contentType = response.headers.get('content-type') || '';
  let data = null;
  if (response.status !== 204) {
    if (contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      const text = await response.text().catch(() => '');
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = { message: text };
        }
      }
    }
  }

  if (!response.ok || (data && data.success === false)) {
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

export const apiClient = {
  request,
  get,
  post,
  put,
  patch,
  del,
  delete: del,
};

export default apiClient;
