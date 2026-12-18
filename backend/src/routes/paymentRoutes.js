import { Router } from 'express';
import { getPool } from '../config/db.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { createPaymentService } from '../services/paymentService.js';
import { AppError } from '../utils/errors.js';

export function createPaymentRouter(dbPoolGetter = getPool) {
  const router = Router();
  const service = createPaymentService(dbPoolGetter);
  const {
    authenticateJwt,
    requireActiveAccount,
    authorizeRoles,
    authorizeApprovedSinger,
  } = createAuthMiddleware(dbPoolGetter);

  router.use(authenticateJwt, requireActiveAccount);

  router.get('/my', authorizeRoles('user'), async (req, res, next) => {
    try {
      const payments = await service.listUserPayments(req.auth.user.id);
      return res.status(200).json({ ok: true, payments });
    } catch (err) {
      return next(err);
    }
  });

  router.get(
    '/singer',
    authorizeRoles('singer'),
    authorizeApprovedSinger,
    async (req, res, next) => {
      try {
        const payments = await service.listSingerPayments(req.auth.user.id);
        return res.status(200).json({ ok: true, payments });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.get('/admin', authorizeRoles('admin'), async (_req, res, next) => {
    try {
      const result = await service.listAdminPayments();
      return res.status(200).json({ ok: true, ...result });
    } catch (err) {
      return next(err);
    }
  });

  router.post(
    '/:bookingId/simulate-demo',
    authorizeRoles('user'),
    async (req, res, next) => {
      try {
        const bookingId = Number(req.params.bookingId);
        if (!Number.isInteger(bookingId) || bookingId <= 0) {
          return next(new AppError('Invalid booking ID.', 400));
        }
        const payment = await service.simulateDemoPayment(
          bookingId,
          req.auth.user.id
        );
        return res.status(200).json({ ok: true, payment });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.post(
    '/:bookingId/confirm-offline',
    authorizeRoles('singer'),
    authorizeApprovedSinger,
    async (req, res, next) => {
      try {
        const bookingId = Number(req.params.bookingId);
        if (!Number.isInteger(bookingId) || bookingId <= 0) {
          return next(new AppError('Invalid booking ID.', 400));
        }
        const payment = await service.confirmOfflinePayment(
          bookingId,
          req.auth.user.id,
          req.body?.confirmed === true
        );
        return res.status(200).json({ ok: true, payment });
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
}
