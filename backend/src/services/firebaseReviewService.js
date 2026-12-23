import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { AppError } from '../utils/errors.js';
import { COLLECTIONS } from './firestoreService.js';

export function createFirebaseReviewService(dbGetter = getFirestoreDb) {
  async function submitReview({ userUid, hiringRequestId, rating, comment }) {
    const r = Number(rating);
    const c = String(comment || '').trim();
    if (!Number.isInteger(r) || r < 1 || r > 5) throw new AppError('Rating must be between 1 and 5.', 400);
    if (c.length < 5) throw new AppError('Review comment must be at least 5 characters.', 400);

    const db = dbGetter();
    const hrRef = db.collection(COLLECTIONS.HIRING_REQUESTS).doc(String(hiringRequestId));
    const revRef = db.collection(COLLECTIONS.REVIEWS).doc(String(hiringRequestId));

    return db.runTransaction(async (tx) => {
      const [hrSnap, revSnap] = await Promise.all([tx.get(hrRef), tx.get(revRef)]);
      if (!hrSnap.exists) throw new AppError('Booking not found.', 404);
      const hr = hrSnap.data();
      if (hr.userUid !== String(userUid)) throw new AppError('You can only review your own bookings.', 403);
      if (hr.status !== 'Completed') throw new AppError('Only Completed bookings can be reviewed.', 400);
      if (revSnap.exists) throw new AppError('You have already reviewed this booking.', 409);

      const data = {
        hiringRequestId: String(hiringRequestId),
        userUid: String(userUid),
        singerUid: hr.singerUid || null,
        singerKey: hr.singerKey || '',
        rating: r,
        comment: c,
        moderationStatus: 'Visible',
        moderationReason: null,
        moderatedByUid: null,
        moderatedAt: null,
        createdAt: new Date().toISOString(),
      };
      tx.set(revRef, data);
      return { id: revRef.id, ...data };
    });
  }

  return { submitReview };
}
