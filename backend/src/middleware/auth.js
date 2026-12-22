import { getPool } from '../config/db.js';
import { parseCookies, SESSION_COOKIE_NAME } from '../utils/cookies.js';
import { AppError } from '../utils/errors.js';
import { verifyAuthToken } from '../utils/jwt.js';

function extractToken(req) {
  const authHeader = String(req.headers.authorization || '').trim();
  if (/^bearer\s+/i.test(authHeader)) {
    const bearerToken = authHeader.replace(/^bearer\s+/i, '').trim();
    if (bearerToken) {
      return bearerToken;
    }
  }

  const cookies =
    req.cookies && typeof req.cookies === 'object'
      ? req.cookies
      : parseCookies(req.headers.cookie || '');

  return String(cookies[SESSION_COOKIE_NAME] || '').trim();
}

export function createAuthMiddleware(dbPoolGetter = getPool) {
  async function authenticateJwt(req, _res, next) {
    try {
      const token = extractToken(req);
      if (!token) {
        return next(new AppError('Authentication session is required.', 401));
      }

      let payload;
      try {
        payload = verifyAuthToken(token);
      } catch (err) {
        if (err.name === 'TokenExpiredError') {
          return next(new AppError('Authentication token has expired.', 401));
        }
        return next(new AppError('Invalid authentication token.', 401));
      }

      if (!payload?.sub || !payload?.jti) {
        return next(new AppError('Invalid authentication token.', 401));
      }

      const pool = dbPoolGetter();
      const [revoked] = await pool.query(
        'SELECT id FROM revoked_tokens WHERE jti = ? LIMIT 1',
        [payload.jti]
      );
      if (revoked.length > 0) {
        return next(new AppError('Authentication token has been revoked.', 401));
      }

      const [rows] = await pool.query(
        `SELECT u.id, u.name, u.email, u.mobile, u.role, u.city, u.account_status, u.password_changed_at,
                sp.stage_name, sp.approval_status, sp.review_reason, sp.reviewed_at
         FROM users u
         LEFT JOIN singer_profiles sp ON sp.user_id = u.id
         WHERE u.id = ?
         LIMIT 1`,
        [Number(payload.sub)]
      );

      if (rows.length === 0) {
        return next(new AppError('User account not found.', 401));
      }

      const dbUser = rows[0];
      if (dbUser.password_changed_at && payload.iat) {
        const changedAtMs = new Date(dbUser.password_changed_at).getTime();
        if (Number.isFinite(changedAtMs) && payload.iat * 1000 < changedAtMs) {
          return next(
            new AppError(
              'Session expired after password reset. Please sign in again.',
              401
            )
          );
        }
      }

      if (dbUser.account_status !== 'Active') {
        return next(
          new AppError('Account is inactive or suspended.', 403)
        );
      }

      if (dbUser.role === 'singer' && dbUser.approval_status !== 'Approved') {
        return next(
          new AppError(
            dbUser.approval_status === 'Rejected'
              ? 'Your singer profile application has been rejected by the admin.'
              : 'Your singer profile is currently pending admin approval.',
            403,
            {
              code:
                dbUser.approval_status === 'Rejected'
                  ? 'SINGER_REJECTED'
                  : 'SINGER_PENDING_APPROVAL',
              approvalStatus: dbUser.approval_status || 'Pending Review',
            }
          )
        );
      }

      req.auth = {
        jti: payload.jti,
        exp: payload.exp,
        user: {
          id: dbUser.id,
          name: dbUser.stage_name || dbUser.name,
          fullName: dbUser.name,
          email: dbUser.email,
          mobile: dbUser.mobile,
          role: dbUser.role,
          city: dbUser.city,
          accountStatus: dbUser.account_status,
          ...(dbUser.role === 'singer'
            ? {
                status: dbUser.approval_status || 'Pending Review',
                reviewReason: dbUser.review_reason || '',
                reviewedAt: dbUser.reviewed_at || null,
              }
            : {}),
        },
      };

      return next();
    } catch (err) {
      return next(err);
    }
  }

  function requireActiveAccount(req, _res, next) {
    if (!req.auth?.user || req.auth.user.accountStatus !== 'Active') {
      return next(new AppError('Account is not active.', 403));
    }
    return next();
  }

  function authorizeRoles(...allowedRoles) {
    return (req, _res, next) => {
      if (!req.auth?.user) {
        return next(new AppError('Authentication required.', 401));
      }
      if (!allowedRoles.includes(req.auth.user.role)) {
        return next(
          new AppError('You do not have permission to access this resource.', 403)
        );
      }
      return next();
    };
  }

  function authorizeApprovedSinger(req, _res, next) {
    if (!req.auth?.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (req.auth.user.role !== 'singer') {
      return next(
        new AppError('You do not have permission to access this resource.', 403)
      );
    }
    if (req.auth.user.status !== 'Approved') {
      return next(
        new AppError('Singer account approval is required for this resource.', 403)
      );
    }
    return next();
  }

  return {
    authenticateJwt,
    requireActiveAccount,
    authorizeRoles,
    authorizeApprovedSinger,
  };
}

export const {
  authenticateJwt,
  requireActiveAccount,
  authorizeRoles,
  authorizeApprovedSinger,
} = createAuthMiddleware();