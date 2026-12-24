import { Router } from 'express';
import { getPool } from '../config/db.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { createNotificationService } from '../services/notificationService.js';
import { AppError } from '../utils/errors.js';

export function createNotificationRouter(dbPoolGetter = getPool) {
  const router = Router();
  const service = createNotificationService(dbPoolGetter);
  const { authenticateJwt, requireActiveAccount } =
    createAuthMiddleware(dbPoolGetter);

  router.use(authenticateJwt, requireActiveAccount);

  router.get('/', async (req, res, next) => {
    try {
      const notifications = await service.listForUser(req.auth.user.id);
      return res.status(200).json({ ok: true, notifications });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/read-all', async (req, res, next) => {
    try {
      await service.markAllRead(req.auth.user.id);
      return res.status(200).json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/read', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return next(new AppError('Invalid notification ID.', 400));
      }
      await service.markRead(id, req.auth.user.id);
      return res.status(200).json({ ok: true, id, isRead: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
