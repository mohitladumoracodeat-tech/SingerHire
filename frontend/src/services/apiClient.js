const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const TOKEN_STORAGE_KEY = 'singerhire_token';
const STALE_DEMO_KEYS = [
  'singerhire_users',
  'singerhire_requests',
  'singerhire_favourites',
];

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearStoredAuth({ clearStaleDemoKeys = false } = {}) {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    if (clearStaleDemoKeys) {
      for (const key of STALE_DEMO_KEYS) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'SingerHire',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      headers,
    });
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Unable to connect to the server. Please ensure the backend is running.',
    };
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      clearStoredAuth();
    }
    return {
      ok: false,
      status: response.status,
      error: data?.error || `Request failed (${response.status}).`,
      data,
    };
  }

  return {
    ok: true,
    status: response.status,
    data,
  };
}
