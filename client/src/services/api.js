import { STORAGE_KEYS } from '../utils/constants';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const SKIP_REFRESH_ENDPOINTS = ['/auth/login', '/auth/pkce', '/auth/register', '/auth/refresh', '/auth/logout'];

let refreshPromise = null;

const refreshAccessSession = async () => {
  if (!refreshPromise) {
    refreshPromise = fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
      .then((res) => {
        if (!res.ok) {
          localStorage.removeItem(STORAGE_KEYS.USER_DATA);
          return false;
        }
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

export const apiClient = async (endpoint, options = {}, hasRetried = false) => {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;

  try {
    const res = await fetch(url, {
      ...options,
      credentials: 'include',
      headers,
    });

    const shouldAttemptRefresh =
      res.status === 401 &&
      !hasRetried &&
      !SKIP_REFRESH_ENDPOINTS.some((path) => endpoint.startsWith(path));

    if (shouldAttemptRefresh) {
      const refreshed = await refreshAccessSession();
      if (refreshed) {
        return await apiClient(endpoint, options, true);
      }
    }

    const payload = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errorMsg = payload.message || `Request failed with status ${res.status}`;
      const err = new Error(errorMsg);
      err.status = res.status;
      err.data = payload;
      throw err;
    }

    // Unwrap standardized { success: true, message, data } backend responses
    if (payload && payload.success === true && Object.prototype.hasOwnProperty.call(payload, 'data')) {
      return payload.data !== null && payload.data !== undefined
        ? payload.data
        : { success: true, message: payload.message };
    }

    return payload;
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error.message);
    throw error;
  }
};

export default apiClient;
