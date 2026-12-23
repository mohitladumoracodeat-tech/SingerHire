import { getFirebaseAuth } from '../config/firebaseAdmin.js';
import { AppError } from '../utils/errors.js';

const VALID_ROLES = new Set(['admin', 'singer', 'user']);

function extractBearerToken(req) {
  const header = req.headers?.authorization || '';
  const match = /^bearer\s+(.+)$/i.exec(String(header).trim());
  return match ? match[1].trim() : null;
}

export function createFirebaseAuthMiddleware(authGetter = getFirebaseAuth) {
  async function authenticateFirebase(req, _res, next) {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        return next(new AppError('Authentication token is required.', 401));
      }

      const auth = authGetter();
      const decoded = await auth.verifyIdToken(token, true);
      const role = decoded.role || null;

      if (!role || !VALID_ROLES.has(role)) {
        return next(new AppError('Invalid or missing account role.', 403));
      }

      req.auth = {
        uid: decoded.uid,
        email: decoded.email || '',
        role,
        legacyId: decoded.legacyId ?? null,
        accountStatus: decoded.accountStatus || 'Active',
        approvalStatus: decoded.approvalStatus ?? null,
        claims: decoded,
      };
      return next();
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/id-token-expired') {
        return next(new AppError('Authentication token has expired.', 401));
      }
      if (code === 'auth/id-token-revoked') {
        return next(new AppError('Authentication token has been revoked.', 401));
      }
      return next(new AppError('Invalid authentication token.', 401));
    }
  }

  function requireActiveAccount(req, _res, next) {
    if (!req.auth) {
      return next(new AppError('Authentication is required.', 401));
    }
    if (req.auth.accountStatus !== 'Active') {
      return next(new AppError('Your account is suspended or inactive.', 403));
    }
    return next();
  }

  function authorizeRoles(...allowedRoles) {
    const allowed = new Set(allowedRoles);
    return (req, _res, next) => {
      if (!req.auth) {
        return next(new AppError('Authentication is required.', 401));
      }
      if (!allowed.has(req.auth.role)) {
        return next(new AppError('You do not have permission to perform this action.', 403));
      }
      return next();
    };
  }

  function authorizeApprovedSinger(req, _res, next) {
    if (!req.auth) {
      return next(new AppError('Authentication is required.', 401));
    }
    if (req.auth.role !== 'singer') {
      return next(new AppError('Singer access required.', 403));
    }
    if (req.auth.approvalStatus !== 'Approved') {
      return next(new AppError('Your singer profile is not approved yet.', 403));
    }
    return next();
  }

  return {
    authenticateFirebase,
    requireActiveAccount,
    authorizeRoles,
    authorizeApprovedSinger,
  };
}
