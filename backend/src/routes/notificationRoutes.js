import { Router } from 'express';
import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { createFirebaseAuthMiddleware } from '../middleware/firebaseAuth.js';
import { createFirebaseNotificationService } from '../services/firebaseNotificationService.js';
import { COLLECTIONS } from '../services/firestoreService.js';
import { AppError } from '../utils/errors.js';

export function createNotificationRouter(dbGetter = getFirestoreDb) {
  const router = Router();
  const notifService = createFirebaseNotificationService(dbGetter);
  const { authenticateFirebase, requireActiveAccount } =
    createFirebaseAuthMiddleware();

  router.use(authenticateFirebase, requireActiveAccount);

  router.get('/', async (req, res, next) => {
    try {
      const notifications = await notifService.listNotifications(req.auth.uid);
      return res.status(200).json({ ok: true, notifications });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/read-all', async (req, res, next) => {
    try {
      const db = dbGetter();
      const snap = await db
        .collection(COLLECTIONS.NOTIFICATIONS)
        .where('recipientUid', '==', req.auth.uid)
        .where('isRead', '==', false)
        .get();
      if (!snap.empty) {
        const batch = db.batch();
        for (const doc of snap.docs) {
          batch.update(doc.ref, { isRead: true });
        }
        await batch.commit();
      }
      return res.status(200).json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/read', async (req, res, next) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        return next(new AppError('Invalid notification ID.', 400));
      }
      await notifService.markNotificationRead(req.auth.uid, id);
      return res.status(200).json({ ok: true, id, isRead: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
