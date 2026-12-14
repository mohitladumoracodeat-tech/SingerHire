import { DEFAULT_MOCK_USERS } from '../data/mockUsers';

export const AUTH_KEYS = {
  TOKEN: 'singerhire_token',
  SESSION: 'singerhire_session',
  USERS: 'singerhire_users',
  SINGER_PROFILE: 'singerhire_singer_profile',
};

export function getStoredToken() {
  try {
    return localStorage.getItem(AUTH_KEYS.TOKEN) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(AUTH_KEYS.TOKEN, token);
    } else {
      localStorage.removeItem(AUTH_KEYS.TOKEN);
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredUsers() {
  try {
    const raw = localStorage.getItem(AUTH_KEYS.USERS);
    if (raw) return JSON.parse(raw);
    localStorage.setItem(AUTH_KEYS.USERS, JSON.stringify(DEFAULT_MOCK_USERS));
    return DEFAULT_MOCK_USERS;
  } catch {
    return DEFAULT_MOCK_USERS;
  }
}

export function saveStoredUser(newUser) {
  const users = getStoredUsers();
  const next = [...users, newUser];
  try {
    localStorage.setItem(AUTH_KEYS.USERS, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return newUser;
}

export function getStoredSession() {
  try {
    const token = getStoredToken();
    if (!token) return null;
    const raw = localStorage.getItem(AUTH_KEYS.SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(session) {
  try {
    if (session) {
      localStorage.setItem(AUTH_KEYS.SESSION, JSON.stringify(session));
    } else {
      localStorage.removeItem(AUTH_KEYS.SESSION);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAuthStorage() {
  setStoredToken(null);
  setStoredSession(null);
}

export function getDashboardPathByRole(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'singer') return '/singer/dashboard';
  return '/user/dashboard';
}
