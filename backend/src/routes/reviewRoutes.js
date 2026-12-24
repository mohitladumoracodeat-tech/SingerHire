import { Router } from 'express';
import { getPool } from '../config/db.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { createNotification } from '../services/notificationService.js';
import { AppError } from '../utils/errors.js';

export function createReviewRouter(dbPoolGetter = getPool) {
  const router = Router();
  const { authenticateJwt, requireActiveAccount, authorizeRoles } =
    createAuthMiddleware(dbPoolGetter);

  // Public visible reviews for a singer + calculated aggregate rating
  router.get('/singer/:singerKey', async (req, res, next) => {
    try {
      const singerKey = String(req.params.singerKey || '').trim();
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS reviewer_name
         FROM reviews r
         INNER JOIN users u ON u.id = r.user_id
         WHERE (r.singer_key = ? OR (? REGEXP '^[0-9]+$' AND r.singer_user_id = ?))
           AND r.moderation_status = 'Visible'
         ORDER BY r.created_at DESC`,
        [singerKey, singerKey, Number(singerKey) || 0]
      );
      const count = rows.length;
      const avgRating =
        count > 0
          ? Number(
              (rows.reduce((s, r) => s + Number(r.rating), 0) / count).toFixed(1)
            )
          : 0;
      return res.status(200).json({
        ok: true,
        avgRating,
        reviewCount: count,
        reviews: rows.map((r) => ({
          id: r.id,
          rating: Number(r.rating),
          comment: r.comment,
          reviewerName: r.reviewer_name,
          createdAt: r.created_at,
        })),
      });
    } catch (err) {
      return next(err);
    }
  });

  // User lists own submitted reviews
  router.get(
    '/my',
    authenticateJwt,
    requireActiveAccount,
    authorizeRoles('user'),
    async (req, res, next) => {
      try {
        const pool = dbPoolGetter();
        const [rows] = await pool.query(
          `SELECT r.*, hr.reference, hr.singer_name
           FROM reviews r
           INNER JOIN hiring_requests hr ON hr.id = r.hiring_request_id
           WHERE r.user_id = ?
           ORDER BY r.created_at DESC`,
          [req.auth.user.id]
        );
        return res.status(200).json({ ok: true, reviews: rows });
      } catch (err) {
        return next(err);
      }
    }
  );

  // User submits review ONLY for own Completed booking (one per booking)
  router.post(
    '/',
    authenticateJwt,
    requireActiveAccount,
    authorizeRoles('user'),
    async (req, res, next) => {
      try {
        const hiringRequestId = Number(req.body?.hiringRequestId);
        const rating = Number(req.body?.rating);
        const comment = String(req.body?.comment || '').trim();

        if (!Number.isInteger(hiringRequestId) || hiringRequestId <= 0) {
          return next(new AppError('Valid booking ID is required.', 400));
        }
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
          return next(new AppError('Rating must be between 1 and 5.', 400));
        }
        if (comment.length < 5) {
          return next(new AppError('Review comment must be at least 5 characters.', 400));
        }

        const pool = dbPoolGetter();
        const [hrRows] = await pool.query(
          'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1',
          [hiringRequestId]
        );
        if (hrRows.length === 0) {
          return next(new AppError('Booking not found.', 404));
        }
        const hr = hrRows[0];
        if (Number(hr.user_id) !== Number(req.auth.user.id)) {
          return next(
            new AppError('You can only review your own bookings.', 403)
          );
        }
        if (hr.status !== 'Completed') {
          return next(
            new AppError('Only Completed bookings can be reviewed.', 400)
          );
        }

        const [existing] = await pool.query(
          'SELECT id FROM reviews WHERE hiring_request_id = ? AND user_id = ? LIMIT 1',
          [hiringRequestId, req.auth.user.id]
        );
        if (existing.length > 0) {
          return next(
            new AppError('You have already reviewed this booking.', 409)
          );
        }

        const [result] = await pool.query(
          `INSERT INTO reviews (hiring_request_id, user_id, singer_user_id, singer_key, rating, comment, moderation_status)
           VALUES (?, ?, ?, ?, ?, ?, 'Visible')`,
          [
            hiringRequestId,
            req.auth.user.id,
            hr.singer_user_id,
            hr.singer_key,
            rating,
            comment,
          ]
        );

        if (hr.singer_user_id) {
          await createNotification(pool, {
            recipientUserId: hr.singer_user_id,
            type: 'review_received',
            title: 'New Booking Review',
            message: `You received a ${rating}-star review for booking ${hr.reference}.`,
            link: '/singer/reviews',
            dedupeKey: `review_${result.insertId}`,
          }).catch(() => {});
        }

        const [created] = await pool.query(
          'SELECT * FROM reviews WHERE id = ? LIMIT 1',
          [result.insertId]
        );
        return res.status(201).json({ ok: true, review: created[0] });
      } catch (err) {
        return next(err);
      }
    }
  );

  // Admin review moderation
  router.get(
    '/admin/all',
    authenticateJwt,
    requireActiveAccount,
    authorizeRoles('admin'),
    async (_req, res, next) => {
      try {
        const pool = dbPoolGetter();
        const [rows] = await pool.query(
          `SELECT r.*, u.name AS reviewer_name, hr.reference, hr.singer_name
           FROM reviews r
           INNER JOIN users u ON u.id = r.user_id
           INNER JOIN hiring_requests hr ON hr.id = r.hiring_request_id
           ORDER BY r.created_at DESC`
        );
        return res.status(200).json({ ok: true, reviews: rows });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.patch(
    '/admin/:id/moderate',
    authenticateJwt,
    requireActiveAccount,
    authorizeRoles('admin'),
    async (req, res, next) => {
      try {
        const id = Number(req.params.id);
        const status = String(req.body?.moderationStatus || '').trim();
        const reason = String(req.body?.reason || '').trim();
        if (!Number.isInteger(id) || id <= 0) {
          return next(new AppError('Invalid review ID.', 400));
        }
        if (!['Visible', 'Hidden', 'Flagged'].includes(status)) {
          return next(new AppError('Invalid moderation status.', 400));
        }
        const pool = dbPoolGetter();
        const [upd] = await pool.query(
          `UPDATE reviews
           SET moderation_status = ?, moderation_reason = ?, moderated_by = ?, moderated_at = NOW()
           WHERE id = ?`,
          [status, reason || null, req.auth.user.id, id]
        );
        if (upd.affectedRows === 0) {
          return next(new AppError('Review not found.', 404));
        }
        const [rows] = await pool.query('SELECT * FROM reviews WHERE id = ? LIMIT 1', [id]);
        return res.status(200).json({ ok: true, review: rows[0] });
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
}
