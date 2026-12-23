import { Router } from 'express';
import { getPool } from '../config/db.js';
import { createAdminController } from '../controllers/adminController.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { createAdminService } from '../services/adminService.js';
import { AppError } from '../utils/errors.js';
import { compressImageOrPassthrough } from '../services/imageCompressionService.js';

export function createAdminRouter(dbPoolGetter = getPool) {
  const router = Router();
  const service = createAdminService(dbPoolGetter);
  const controller = createAdminController(service);
  const { authenticateJwt, requireActiveAccount, authorizeRoles } =
    createAuthMiddleware(dbPoolGetter);

  router.use(authenticateJwt, requireActiveAccount, authorizeRoles('admin'));

  router.get('/dashboard', async (_req, res, next) => {
    try {
      const stats = await service.getDashboardStats();
      return res.status(200).json({ ok: true, stats });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/users', async (_req, res, next) => {
    try {
      const users = await service.listUsers();
      return res.status(200).json({ ok: true, users });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/users/:userId/status', async (req, res, next) => {
    try {
      const userId = Number(req.params.userId);
      if (!Number.isInteger(userId) || userId <= 0) {
        return next(new AppError('Invalid user ID.', 400));
      }
      const user = await service.updateUserAccountStatus(
        userId,
        String(req.body?.accountStatus || '').trim()
      );
      return res.status(200).json({ ok: true, user });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/singers', controller.listSingers);
  router.patch('/singers/:singerUserId/approval', controller.updateSingerApproval);

  router.get('/categories', async (_req, res, next) => {
    try {
      const categories = await service.listCategories();
      return res.status(200).json({ ok: true, categories });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/categories', async (req, res, next) => {
    try {
      const category = await service.createCategory(req.body || {});
      return res.status(201).json({ ok: true, category });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/categories/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return next(new AppError('Invalid category ID.', 400));
      }
      const category = await service.updateCategory(id, req.body || {});
      return res.status(200).json({ ok: true, category });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/settings/:key', async (req, res, next) => {
    try {
      const value = await service.getSetting(String(req.params.key || '').trim());
      return res.status(200).json({ ok: true, value });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/settings/:key', async (req, res, next) => {
    try {
      const key = String(req.params.key || '').trim();
      if (!['cms', 'platform', 'admin_profile'].includes(key)) {
        return next(new AppError('Invalid settings key.', 400));
      }
      const value = await service.saveSetting(
        key,
        req.body?.value,
        req.auth.user.id
      );
      return res.status(200).json({ ok: true, value });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/profile', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        `SELECT u.id, u.name, u.email, u.mobile, u.city, us.photo_url, us.department
         FROM users u
         LEFT JOIN user_settings us ON us.user_id = u.id
         WHERE u.id = ? LIMIT 1`,
        [req.auth.user.id]
      );
      if (rows.length === 0) return next(new AppError('Admin not found.', 404));
      const r = rows[0];
      return res.status(200).json({
        ok: true,
        profile: {
          id: r.id,
          name: r.name,
          email: r.email,
          mobile: r.mobile,
          city: r.city,
          department: r.department || 'Trust & Safety',
          photoUrl: r.photo_url || '',
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/profile', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [exRows] = await pool.query(
        `SELECT u.name, u.email, u.mobile, u.city, us.photo_url, us.department
         FROM users u
         LEFT JOIN user_settings us ON us.user_id = u.id
         WHERE u.id = ? LIMIT 1`,
        [req.auth.user.id]
      );
      const ex = exRows[0] || {};
      const b = req.body || {};
      const name = b.name !== undefined ? String(b.name || '').trim() : ex.name || req.auth.user.name;
      const email = b.email !== undefined ? String(b.email || '').trim().toLowerCase() : ex.email || req.auth.user.email;
      const mobile = b.mobile !== undefined ? String(b.mobile || '').trim() : ex.mobile || '';
      const city = b.city !== undefined ? String(b.city || '').trim() : ex.city || req.auth.user.city;
      const department = b.department !== undefined ? String(b.department || '').trim() : ex.department || 'Trust & Safety';
      const photoUrl =
        b.photoUrl !== undefined
          ? await compressImageOrPassthrough(b.photoUrl, 'profile')
          : ex.photo_url || null;

      if (!name || !email) {
        return next(new AppError('Name and email are required.', 400));
      }
      await pool.query(
        'UPDATE users SET name = ?, email = ?, mobile = ?, city = ? WHERE id = ?',
        [name, email, mobile || ex.mobile, city, req.auth.user.id]
      );
      await pool.query(
        `INSERT INTO user_settings (user_id, photo_url, department)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE photo_url = VALUES(photo_url), department = VALUES(department)`,
        [req.auth.user.id, photoUrl, department]
      );
      return res.status(200).json({ ok: true, message: 'Admin profile saved.' });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
