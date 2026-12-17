import { Router } from 'express';
import { createAuthController } from '../controllers/authController.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { createAuthService } from '../services/authService.js';
import { getPool } from '../config/db.js';

export function createAuthRouter(dbPoolGetter = getPool) {
  const router = Router();
  const service = createAuthService(dbPoolGetter);
  const controller = createAuthController(service);
  const { authenticateJwt, requireActiveAccount } =
    createAuthMiddleware(dbPoolGetter);

  router.post('/register/user', authRateLimiter, controller.registerUser);
  router.post('/register/singer', authRateLimiter, controller.registerSinger);
  router.post('/login', authRateLimiter, controller.login);
  router.post('/forgot-password', authRateLimiter, controller.forgotPassword);
  router.post('/forgot-password/request-otp', authRateLimiter, controller.requestOtp);
  router.post('/forgot-password/verify-otp', authRateLimiter, controller.verifyOtp);
  router.post('/forgot-password/reset-password', authRateLimiter, controller.resetPasswordWithOtp);
  router.get('/me', authenticateJwt, requireActiveAccount, controller.me);
  router.post('/logout', authenticateJwt, controller.logout);
  router.post('/change-password', authenticateJwt, requireActiveAccount, controller.changePassword);

  return router;
}
