import { parseCookies, SESSION_COOKIE_NAME } from '../utils/cookies.js';
import { AppError } from '../utils/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function createCsrfMiddleware(allowedOrigins = []) {
  const allowedSet = new Set(
    Array.isArray(allowedOrigins) ? allowedOrigins : [allowedOrigins]
  );

  return function csrfProtection(req, _res, next) {
    if (SAFE_METHODS.has(req.method)) {
      return next();
    }

    const origin = req.headers.origin;
    if (origin && !allowedSet.has(origin)) {
      return next(new AppError('CSRF protection: origin not allowed.', 403));
    }

    const cookies = parseCookies(req.headers.cookie || '');
    const hasSessionCookie = Boolean(cookies[SESSION_COOKIE_NAME]);
    if (hasSessionCookie && req.headers['x-requested-with'] !== 'SingerHire') {
      return next(
        new AppError('CSRF protection: missing or invalid request header.', 403)
      );
    }

    return next();
  };
}
