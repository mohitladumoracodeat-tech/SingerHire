import { createAuthService } from '../services/authService.js';
import { AppError } from '../utils/errors.js';
import {
  validateForgotPassword,
  validateLogin,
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
      return res.status(200).json({ ok: true, ...result });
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

  return {
    registerUser,
    registerSinger,
    login,
    me,
    logout,
    forgotPassword,
  };
}
