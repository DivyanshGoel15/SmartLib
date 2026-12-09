const STATUS_FALLBACKS = {
  400: 'Invalid request. Please check your input and try again.',
  401: 'Your session has expired or is invalid. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  409: 'This record already exists or conflicts with current data.',
  422: 'Validation failed. Please review the highlighted fields.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'A server error occurred. Please try again shortly.',
};

/**
 * Normalizes Axios/HTTP errors into a safe, user-facing message without leaking stack traces.
 *
 * @param {any} error
 * @param {string} [baseUrl='']
 * @returns {{ message: string, status: number, data: unknown }}
 */
export function normalizeApiError(error, baseUrl = '') {
  if (!error) {
    return { message: 'An unexpected error occurred.', status: 0, data: null };
  }

  if (error.code === 'ECONNABORTED' || String(error.message || '').toLowerCase().includes('timeout')) {
    return {
      message: 'The request timed out. Please try again.',
      status: 0,
      data: null,
    };
  }

  if (!error.response) {
    return {
      message: baseUrl
        ? `Unable to reach the SmartLib server at ${baseUrl}. Please check your connection.`
        : 'Unable to reach the SmartLib server. Please check your connection.',
      status: 0,
      data: null,
    };
  }

  const { status, data } = error.response;
  const backendMessage =
    data && typeof data === 'object'
      ? data.message || data.error
      : null;

  const safeMessage =
    (typeof backendMessage === 'string' && backendMessage.trim()) ||
    STATUS_FALLBACKS[status] ||
    `Request failed with status ${status}.`;

  return {
    message: safeMessage,
    status,
    data: data ?? null,
  };
}
