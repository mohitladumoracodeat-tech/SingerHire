import { Router } from 'express';
import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { createFirebaseAuthMiddleware } from '../middleware/firebaseAuth.js';
import { createFirebaseNotificationService } from '../services/firebaseNotificationService.js';
import { createFirebaseUserService } from '../services/firebaseUserService.js';
import { COLLECTIONS } from '../services/firestoreService.js';
import { AppError } from '../utils/errors.js';

export function createUserRouter(dbGetter = getFirestoreDb) {
  const router = Router();
  const userService = createFirebaseUserService({ dbGetter });
  const notifService = createFirebaseNotificationService(dbGetter);
  const { authenticateFirebase, requireActiveAccount, authorizeRoles } =
    createFirebaseAuthMiddleware();

  router.use(authenticateFirebase, requireActiveAccount, authorizeRoles('user'));

  router.get('/profile', async (req, res, next) => {
    try {
      const profile = await userService.getUserProfile(req.auth.uid);
      return res.status(200).json({ ok: true, profile });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/profile', async (req, res, next) => {
    try {
      await userService.updateUserProfile(req.auth.uid, req.body || {});
      return res.status(200).json({ ok: true, message: 'User profile updated.' });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/deactivate', async (req, res, next) => {
    try {
      await userService.deactivateUser(req.auth.uid);
      return res.status(200).json({ ok: true, message: 'Account deactivated.' });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/favourites', async (req, res, next) => {
    try {
      const db = dbGetter();
      const snap = await db
        .collection(COLLECTIONS.USER_FAVOURITES)
        .where('userUid', '==', req.auth.uid)
        .get();
      const favouriteIds = snap.docs.map((d) => String(d.data().singerKey || ''));
      return res.status(200).json({ ok: true, favouriteIds });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/favourites/:singerKey/toggle', async (req, res, next) => {
    try {
      const singerKey = String(req.params.singerKey || '').trim();
      if (!singerKey) return next(new AppError('Singer ID is required.', 400));
      const result = await notifService.toggleFavourite(req.auth.uid, singerKey);
      const db = dbGetter();
      const snap = await db
        .collection(COLLECTIONS.USER_FAVOURITES)
        .where('userUid', '==', req.auth.uid)
        .get();
      const favouriteIds = snap.docs.map((d) => String(d.data().singerKey || ''));
      return res.status(200).json({ ok: true, saved: result.saved, favouriteIds });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
