/**
 * SmartLib Shared Axios API Client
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
 */

import axios from 'axios';
import { TOKEN_STORAGE_KEY, UNAUTHORIZED_EVENT } from '../utils/constants.js';
import { normalizeApiError } from '../utils/errorHandler.js';

export { TOKEN_STORAGE_KEY, UNAUTHORIZED_EVENT };

const rawBaseUrl =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
  'http://localhost:5000/api';

export const API_BASE_URL = String(rawBaseUrl).replace(/\/+$/, '');

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export class ApiError extends Error {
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
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    return token ? token.trim() : null;
  } catch {
    return null;
  }
}

function clearStoredToken() {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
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

function cleanParams(params) {
  if (!params || typeof params !== 'object') return undefined;
  const cleaned = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      cleaned[key] = String(value).trim();
    }
  });
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

const fetchAdapter = async (config) => {
  const fullUrl = axios.getUri(config);
  const headersObj =
    config.headers && typeof config.headers.toJSON === 'function'
      ? config.headers.toJSON()
      : { ...(config.headers || {}) };

  const init = {
    method: (config.method || 'GET').toUpperCase(),
    headers: headersObj,
    signal: config.signal,
  };

  if (config.data !== undefined && init.method !== 'GET' && init.method !== 'HEAD') {
    init.body =
      (typeof FormData !== 'undefined' && config.data instanceof FormData) ||
      typeof config.data === 'string'
        ? config.data
        : JSON.stringify(config.data);
  }

  const response = await globalThis.fetch(fullUrl, init);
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

  const axiosResponse = {
    data,
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
    config,
  };

  if (!response.ok) {
    throw new axios.AxiosError(
      `Request failed with status code ${response.status}`,
      axios.AxiosError.ERR_BAD_RESPONSE,
      config,
      null,
      axiosResponse
    );
  }

  return axiosResponse;
};

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  adapter: typeof globalThis.fetch === 'function' ? fetchAdapter : undefined,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

axiosInstance.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token && !config.headers.Authorization && !config.headers.authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.params) {
    config.params = cleanParams(config.params);
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => {
    const data = response.data;
    if (data && typeof data === 'object' && data.success === false) {
      throw new ApiError(
        data.message || data.error || 'Request failed.',
        response.status,
        data
      );
    }
    return data;
  },
  (error) => {
    if (error instanceof ApiError) {
      return Promise.reject(error);
    }
    const hadToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && hadToken) {
      notifyUnauthorized();
    }
    const normalized = normalizeApiError(error, API_BASE_URL);
    return Promise.reject(
      new ApiError(normalized.message, normalized.status, normalized.data)
    );
  }
);

export function request(path, options = {}) {
  const { method = 'GET', body, params, headers, signal, ...rest } = options;
  return axiosInstance.request({
    url: path,
    method,
    data: body,
    params,
    headers,
    signal,
    ...rest,
  });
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
