import { createAuthService } from '../services/authService.js';
import {
  getSessionCookieOptions,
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
      return res.status(200).json({ ok: true, user: result.user });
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
      await service.logout(req.auth.jti, req.auth.exp);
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
    me,
    logout,
    forgotPassword,
    requestOtp,
    verifyOtp,
    resetPasswordWithOtp,
    changePassword,
  };
}
