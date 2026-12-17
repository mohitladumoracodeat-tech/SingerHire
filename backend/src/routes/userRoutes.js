import { Router } from 'express';
import { getPool } from '../config/db.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '../utils/cookies.js';
import { AppError } from '../utils/errors.js';

export function createUserRouter(dbPoolGetter = getPool) {
  const router = Router();
  const { authenticateJwt, requireActiveAccount, authorizeRoles } =
    createAuthMiddleware(dbPoolGetter);

  router.use(authenticateJwt, requireActiveAccount, authorizeRoles('user'));

  router.get('/profile', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        `SELECT u.id, u.name, u.email, u.mobile, u.city,
                us.preferred_genre, us.bio, us.photo_url,
                us.email_notifications, us.sms_notifications, us.marketing_opt_in
         FROM users u
         LEFT JOIN user_settings us ON us.user_id = u.id
         WHERE u.id = ? LIMIT 1`,
        [req.auth.user.id]
      );
      if (rows.length === 0) return next(new AppError('User not found.', 404));
      const r = rows[0];
      return res.status(200).json({
        ok: true,
        profile: {
          id: r.id,
          name: r.name,
          email: r.email,
          mobile: r.mobile,
          city: r.city,
          preferredGenre: r.preferred_genre || 'Bollywood',
          bio: r.bio || '',
          photoUrl: r.photo_url || '',
          emailNotifications: r.email_notifications !== 0,
          smsNotifications: r.sms_notifications !== 0,
          marketingOptIn: Boolean(r.marketing_opt_in),
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/profile', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const b = req.body || {};
      const name = String(b.name || req.auth.user.name).trim();
      const city = String(b.city || req.auth.user.city).trim();
      if (!name || !city) {
        return next(new AppError('Name and city are required.', 400));
      }

      await pool.query('UPDATE users SET name = ?, city = ? WHERE id = ?', [
        name,
        city,
        req.auth.user.id,
      ]);

      await pool.query(
        `INSERT INTO user_settings (user_id, preferred_genre, bio, photo_url, email_notifications, sms_notifications, marketing_opt_in)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           preferred_genre = VALUES(preferred_genre),
           bio = VALUES(bio),
           photo_url = VALUES(photo_url),
           email_notifications = VALUES(email_notifications),
           sms_notifications = VALUES(sms_notifications),
           marketing_opt_in = VALUES(marketing_opt_in)`,
        [
          req.auth.user.id,
          String(b.preferredGenre || 'Bollywood').trim(),
          String(b.bio || '').trim() || null,
          String(b.photoUrl || '').trim() || null,
          b.emailNotifications === false ? 0 : 1,
          b.smsNotifications === false ? 0 : 1,
          b.marketingOptIn ? 1 : 0,
        ]
      );

      return res.status(200).json({ ok: true, message: 'User profile updated.' });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/favourites', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        'SELECT singer_key FROM user_favourites WHERE user_id = ? ORDER BY created_at DESC',
        [req.auth.user.id]
      );
      return res.status(200).json({
        ok: true,
        favouriteIds: rows.map((r) => r.singer_key),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/favourites/:singerKey/toggle', async (req, res, next) => {
    try {
      const singerKey = String(req.params.singerKey || '').trim();
      if (!singerKey) {
        return next(new AppError('Singer key is required.', 400));
      }
      const pool = dbPoolGetter();
      const [existing] = await pool.query(
        'SELECT id FROM user_favourites WHERE user_id = ? AND singer_key = ? LIMIT 1',
        [req.auth.user.id, singerKey]
      );
      let isFavourite = false;
      if (existing.length > 0) {
        await pool.query('DELETE FROM user_favourites WHERE id = ?', [
          existing[0].id,
        ]);
      } else {
        await pool.query(
          'INSERT INTO user_favourites (user_id, singer_key) VALUES (?, ?)',
          [req.auth.user.id, singerKey]
        );
        isFavourite = true;
      }

      const [rows] = await pool.query(
        'SELECT singer_key FROM user_favourites WHERE user_id = ? ORDER BY created_at DESC',
        [req.auth.user.id]
      );
      return res.status(200).json({
        ok: true,
        isFavourite,
        favouriteIds: rows.map((r) => r.singer_key),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/deactivate', async (req, res, next) => {
    try {
      const pool = dbPoolGetter();
      await pool.query(
        "UPDATE users SET account_status = 'Inactive' WHERE id = ?",
        [req.auth.user.id]
      );
      const expiresAt = req.auth.exp
        ? new Date(req.auth.exp * 1000)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await pool.query(
        'INSERT IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)',
        [req.auth.jti, expiresAt]
      );
      const cookieOpts = getSessionCookieOptions(true);
      delete cookieOpts.maxAge;
      res.clearCookie(SESSION_COOKIE_NAME, cookieOpts);
      return res.status(200).json({ ok: true, message: 'Account deactivated.' });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
