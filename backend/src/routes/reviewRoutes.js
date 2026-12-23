import { Router } from 'express';
import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { createFirebaseAuthMiddleware } from '../middleware/firebaseAuth.js';
import { createFirebaseNotificationService } from '../services/firebaseNotificationService.js';
import { createFirebaseReviewService } from '../services/firebaseReviewService.js';
import { COLLECTIONS } from '../services/firestoreService.js';
import { AppError } from '../utils/errors.js';

export function createReviewRouter(dbGetter = getFirestoreDb) {
  const router = Router();
  const reviewService = createFirebaseReviewService(dbGetter);
  const notifService = createFirebaseNotificationService(dbGetter);
  const { authenticateFirebase, requireActiveAccount, authorizeRoles } =
    createFirebaseAuthMiddleware();

  // Public visible reviews for a singer + calculated aggregate rating
  router.get('/singer/:singerKey', async (req, res, next) => {
    try {
      const singerKey = String(req.params.singerKey || '').trim();
      const db = dbGetter();
      const [revSnap, usersSnap] = await Promise.all([
        db.collection(COLLECTIONS.REVIEWS).where('moderationStatus', '==', 'Visible').get(),
        db.collection(COLLECTIONS.USERS).get(),
      ]);
      const usersById = new Map(usersSnap.docs.map((d) => [d.id, d.data()]));
      const singerUid = singerKey.startsWith('sh_') ? singerKey : `sh_${singerKey}`;

      const matched = revSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((r) => r.singerKey === singerKey || r.singerUid === singerUid)
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

      const count = matched.length;
      const avgRating =
        count > 0
          ? Number((matched.reduce((s, r) => s + Number(r.rating || 0), 0) / count).toFixed(1))
          : 0;

      return res.status(200).json({
        ok: true,
        avgRating,
        reviewCount: count,
        reviews: matched.map((r) => ({
          id: r.legacyId ?? r.id,
          rating: Number(r.rating || 0),
          comment: r.comment || '',
          reviewerName: usersById.get(r.userUid)?.name || 'Client',
          createdAt: r.createdAt || '',
        })),
      });
    } catch (err) {
      return next(err);
    }
  });

  // User lists own submitted reviews
  router.get(
    '/my',
    authenticateFirebase,
    requireActiveAccount,
    authorizeRoles('user'),
    async (req, res, next) => {
      try {
        const db = dbGetter();
        const [revSnap, hrSnap] = await Promise.all([
          db.collection(COLLECTIONS.REVIEWS).where('userUid', '==', req.auth.uid).get(),
          db.collection(COLLECTIONS.HIRING_REQUESTS).where('userUid', '==', req.auth.uid).get(),
        ]);
        const hrById = new Map(hrSnap.docs.map((d) => [d.id, d.data()]));
        const reviews = revSnap.docs
          .map((d) => {
            const r = d.data();
            const hr = hrById.get(String(r.hiringRequestId)) || {};
            return {
              id: r.legacyId ?? d.id,
              hiring_request_id: r.hiringRequestId,
              hiringRequestId: r.hiringRequestId,
              rating: Number(r.rating || 0),
              comment: r.comment || '',
              moderation_status: r.moderationStatus,
              created_at: r.createdAt,
              reference: hr.reference || '',
              singer_name: hr.singerName || '',
            };
          })
          .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
        return res.status(200).json({ ok: true, reviews });
      } catch (err) {
        return next(err);
      }
    }
  );

  // User submits review ONLY for own Completed booking (one per booking)
  router.post(
    '/',
    authenticateFirebase,
    requireActiveAccount,
    authorizeRoles('user'),
    async (req, res, next) => {
      try {
        const hiringRequestId = String(req.body?.hiringRequestId || '').trim();
        const rating = Number(req.body?.rating);
        const comment = String(req.body?.comment || '').trim();
        if (!hiringRequestId) {
          return next(new AppError('Valid booking ID is required.', 400));
        }

        const created = await reviewService.submitReview({
          userUid: req.auth.uid,
          hiringRequestId,
          rating,
          comment,
        });

        if (created.singerUid) {
          await notifService
            .createNotification({
              recipientUid: created.singerUid,
              type: 'review_received',
              title: 'New Booking Review',
              message: `You received a ${rating}-star review.`,
              link: '/singer/reviews',
              dedupeKey: `review_${created.id}`,
            })
            .catch(() => {});
        }
        return res.status(201).json({ ok: true, review: created });
      } catch (err) {
        return next(err);
      }
    }
  );

  // Admin review moderation
  router.get(
    '/admin/all',
    authenticateFirebase,
    requireActiveAccount,
    authorizeRoles('admin'),
    async (_req, res, next) => {
      try {
        const db = dbGetter();
        const [revSnap, usersSnap, hrSnap] = await Promise.all([
          db.collection(COLLECTIONS.REVIEWS).get(),
          db.collection(COLLECTIONS.USERS).get(),
          db.collection(COLLECTIONS.HIRING_REQUESTS).get(),
        ]);
        const usersById = new Map(usersSnap.docs.map((d) => [d.id, d.data()]));
        const hrById = new Map(hrSnap.docs.map((d) => [d.id, d.data()]));
        const reviews = revSnap.docs
          .map((d) => {
            const r = d.data();
            const hr = hrById.get(String(r.hiringRequestId)) || {};
            return {
              id: r.legacyId ?? d.id,
              hiring_request_id: r.hiringRequestId,
              rating: Number(r.rating || 0),
              comment: r.comment || '',
              moderation_status: r.moderationStatus,
              moderation_reason: r.moderationReason || null,
              created_at: r.createdAt,
              reviewer_name: usersById.get(r.userUid)?.name || 'Client',
              reference: hr.reference || '',
              singer_name: hr.singerName || '',
            };
          })
          .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
        return res.status(200).json({ ok: true, reviews });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.patch(
    '/admin/:id/moderate',
    authenticateFirebase,
    requireActiveAccount,
    authorizeRoles('admin'),
    async (req, res, next) => {
      try {
        const id = String(req.params.id || '').trim();
        const status = String(req.body?.moderationStatus || '').trim();
        const reason = String(req.body?.reason || '').trim();
        if (!['Visible', 'Hidden', 'Flagged'].includes(status)) {
          return next(new AppError('Invalid moderation status.', 400));
        }
        const db = dbGetter();
        const col = db.collection(COLLECTIONS.REVIEWS);
        let ref = col.doc(id);
        let snap = await ref.get();
        if (!snap.exists && /^\d+$/.test(id)) {
          const q = await col.where('legacyId', '==', Number(id)).get();
          if (!q.empty) {
            ref = q.docs[0].ref;
            snap = q.docs[0];
          }
        }
        if (!snap.exists) return next(new AppError('Review not found.', 404));
        const patch = {
          moderationStatus: status,
          moderationReason: reason || null,
          moderatedByUid: req.auth.uid,
          moderatedAt: new Date().toISOString(),
        };
        await ref.update(patch);
        return res.status(200).json({ ok: true, review: { id: snap.id, ...snap.data(), ...patch } });
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
}
