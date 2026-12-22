import { createAuthService } from '../services/authService.js';
import {
  getLockoutCookieOptions,
  getSessionCookieOptions,
  LOCKOUT_COOKIE_NAME,
  parseCookies,
  SESSION_COOKIE_NAME,
} from '../utils/cookies.js';
import { AppError } from '../utils/errors.js';
import {
  validateForgotPassword,
  validateLogin,
  validateOtpRequest,
  validateOtpResetPassword,
  validateOtpVerify,
  validateSingerRegistration,
  validateUserRegistration,
} from '../validators/authValidators.js';

function getRequestCookies(req) {
  return req.cookies && typeof req.cookies === 'object'
    ? req.cookies
    : parseCookies(req.headers.cookie || '');
}

export function createAuthController(service = createAuthService()) {
  async function registerUser(req, res, next) {
    try {
      const parsed = validateUserRegistration(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const result = await service.registerUser(parsed.data);
      return res.status(201).json({ ok: true, ...result });
    } catch (err) {
      return next(err);
    }
  }

  async function registerSinger(req, res, next) {
    try {
      const parsed = validateSingerRegistration(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const result = await service.registerSinger(parsed.data);
      return res.status(201).json({ ok: true, ...result });
    } catch (err) {
      return next(err);
    }
  }

  async function login(req, res, next) {
    try {
      const parsed = validateLogin(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const result = await service.login(parsed.data);
      const rememberMe = req.body?.rememberMe !== false;
      res.cookie(
        SESSION_COOKIE_NAME,
        result.token,
        getSessionCookieOptions(rememberMe)
      );
      const clearLockOpts = getLockoutCookieOptions();
      delete clearLockOpts.maxAge;
      res.clearCookie(LOCKOUT_COOKIE_NAME, clearLockOpts);
      return res.status(200).json({
        ok: true,
        token: result.token,
        user: result.user,
      });
    } catch (err) {
      if (err.statusCode === 423 && err.details?.code === 'ACCOUNT_LOCKED') {
        const lockUserId = err.details._lockUserId;
        const remainingMs = (err.details.remainingSeconds || 18000) * 1000;
        const { _lockUserId: _ignored, ...publicDetails } = err.details;
        err.details = publicDetails;
        if (lockUserId) {
          res.cookie(
            LOCKOUT_COOKIE_NAME,
            JSON.stringify({ userId: lockUserId }),
            getLockoutCookieOptions(remainingMs)
          );
        }
      }
      return next(err);
    }
  }

  async function lockStatus(req, res, next) {
    try {
      const cookies = getRequestCookies(req);
      const raw = cookies[LOCKOUT_COOKIE_NAME];
      if (!raw) {
        return res.status(200).json({ ok: true, locked: false });
      }
      let parsed = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = null;
      }
      const status = await service.getLockStatus(parsed?.userId);
      if (!status.locked) {
        const clearLockOpts = getLockoutCookieOptions();
        delete clearLockOpts.maxAge;
        res.clearCookie(LOCKOUT_COOKIE_NAME, clearLockOpts);
      }
      return res.status(200).json({ ok: true, ...status });
    } catch (err) {
      return next(err);
    }
  }

  function me(req, res) {
    return res.status(200).json({
      ok: true,
      user: req.auth.user,
    });
  }

  async function logout(req, res, next) {
    try {
      if (req.auth?.jti) {
        await service.logout(req.auth.jti, req.auth.exp);
      }
      const cookieOpts = getSessionCookieOptions(true);
      delete cookieOpts.maxAge;
      res.clearCookie(SESSION_COOKIE_NAME, cookieOpts);
      return res.status(200).json({
        ok: true,
        message: 'Logged out successfully.',
      });
    } catch (err) {
      return next(err);
    }
  }

  async function forgotPassword(req, res, next) {
    try {
      const parsed = validateForgotPassword(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const result = await service.requestPasswordReset(parsed.data);
      return res.status(200).json({ ok: true, ...result });
    } catch (err) {
      return next(err);
    }
  }

  async function requestOtp(req, res, next) {
    try {
      const parsed = validateOtpRequest(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const result = await service.requestOtp(parsed.data);
      return res.status(200).json({ ok: true, ...result });
    } catch (err) {
      return next(err);
    }
  }

  async function verifyOtp(req, res, next) {
    try {
      const parsed = validateOtpVerify(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const result = await service.verifyOtp(parsed.data);
      return res.status(200).json({ ok: true, ...result });
    } catch (err) {
      return next(err);
    }
  }

  async function resetPasswordWithOtp(req, res, next) {
    try {
      const parsed = validateOtpResetPassword(req.body);
      if (!parsed.ok) {
        return next(new AppError(parsed.error, 400));
      }
      const result = await service.resetPasswordWithOtp(parsed.data);
      return res.status(200).json({ ok: true, ...result });
    } catch (err) {
      return next(err);
    }
  }

  async function session(req, res) {
    return res.status(200).json({
      ok: true,
      authenticated: true,
      user: req.auth.user,
    });
  }

  async function changePassword(req, res, next) {
    try {
      const result = await service.changePassword(
        req.auth.user.id,
        String(req.body?.currentPassword || ''),
        String(req.body?.newPassword || '')
      );
      return res.status(200).json({ ok: true, ...result });
    } catch (err) {
      return next(err);
    }
  }

  return {
    registerUser,
    registerSinger,
    login,
    lockStatus,
    me,
    session,
    logout,
    forgotPassword,
    requestOtp,
    verifyOtp,
    resetPasswordWithOtp,
    changePassword,
  };
}