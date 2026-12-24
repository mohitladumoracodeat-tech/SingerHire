import { getFirebaseAuth, getFirestoreDb } from '../config/firebaseAdmin.js';
import { COLLECTIONS } from '../services/firestoreService.js';
import { AppError } from '../utils/errors.js';
import { verifyAuthToken } from '../utils/jwt.js';

const VALID_ROLES = new Set(['admin', 'singer', 'user']);

function extractBearerToken(req) {
  const header = req.headers?.authorization || '';
  const match = /^bearer\s+(.+)$/i.exec(String(header).trim());
  if (match) return match[1].trim();

  const cookieHeader = req.headers?.cookie || '';
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === 'singerhire_session') {
      return decodeURIComponent(part.slice(idx + 1).trim()) || null;
    }
  }
  return null;
}

export function createFirebaseAuthMiddleware(
  authGetter = getFirebaseAuth,
  dbGetter = getFirestoreDb
) {
  async function authenticateFirebase(req, _res, next) {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError('Authentication token is required.', 401));
    }

    // 1. Primary path: verify Firebase ID Token via Admin SDK
    try {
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
    } catch (fbErr) {
      const fbCode = fbErr?.code || '';
      if (fbCode === 'auth/id-token-expired') {
        return next(new AppError('Authentication token has expired.', 401));
      }
      if (fbCode === 'auth/id-token-revoked') {
        return next(new AppError('Authentication token has been revoked.', 401));
      }

      // 2. Dual-run bridge: accept strictly signed HS256 session JWT issued by
      //    legacy authRoutes.js until AuthContext.jsx switches to Firebase ID tokens.
      try {
        const payload = verifyAuthToken(token);
        const sub = String(payload?.sub || '').trim();
        const role = String(payload?.role || '').trim();
        if (!sub || !VALID_ROLES.has(role)) {
          return next(new AppError('Invalid authentication token.', 401));
        }
        const uid = sub.startsWith('sh_') ? sub : `sh_${sub}`;
        let userDoc = null;
        try {
          const snap = await dbGetter().collection(COLLECTIONS.USERS).doc(uid).get();
          if (snap.exists) userDoc = snap.data();
        } catch {
          // ignore lookup failure, fall back strictly to verified JWT claims
        }
        const resolvedRole = userDoc?.role || role;
        if (!VALID_ROLES.has(resolvedRole)) {
          return next(new AppError('Invalid or missing account role.', 403));
        }
        req.auth = {
          uid,
          email: userDoc?.email || '',
          role: resolvedRole,
          legacyId: userDoc?.legacyId ?? (Number(sub) || null),
          accountStatus: userDoc?.accountStatus || 'Active',
          approvalStatus: null,
          claims: payload,
        };
        return next();
      } catch {
        return next(new AppError('Invalid authentication token.', 401));
      }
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
