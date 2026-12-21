import { getConfig } from '../config/env.js';

export const SESSION_COOKIE_NAME = 'singerhire_session';
export const LOCKOUT_COOKIE_NAME = 'singerhire_lockout';

export function parseCookies(cookieHeader = '') {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

export function getSessionCookieOptions(rememberMe = true) {
  const { nodeEnv, cookieSameSite } = getConfig();
  const isProd = nodeEnv === 'production';
  const sameSite = isProd && cookieSameSite === 'none' ? 'none' : cookieSameSite === 'strict' ? 'strict' : 'lax';
  const base = {
    httpOnly: true,
    secure: isProd || sameSite === 'none',
    sameSite,
    path: '/',
  };
  if (rememberMe !== false) {
    base.maxAge = 7 * 24 * 60 * 60 * 1000;
  }
  return base;
}

export function getLockoutCookieOptions(maxAgeMs = 5 * 60 * 60 * 1000) {
  const { nodeEnv, cookieSameSite } = getConfig();
  const isProd = nodeEnv === 'production';
  const sameSite = isProd && cookieSameSite === 'none' ? 'none' : cookieSameSite === 'strict' ? 'strict' : 'lax';
  return {
    httpOnly: true,
    secure: isProd || sameSite === 'none',
    sameSite,
    path: '/',
    maxAge: Math.max(1000, maxAgeMs),
  };
}
