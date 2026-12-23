import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { AppError } from '../utils/errors.js';
import { COLLECTIONS } from './firestoreService.js';
import { createFirebaseNotificationService } from './firebaseNotificationService.js';

export function createFirebaseHiringService(dbGetter = getFirestoreDb) {
  const notifSvc = createFirebaseNotificationService(dbGetter);

  async function transitionBySinger({ requestId, singerUid, status, rejectionReason = null }) {
    const db = dbGetter();
    const reqRef = db.collection(COLLECTIONS.HIRING_REQUESTS).doc(String(requestId));

    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(reqRef);
      if (!snap.exists) throw new AppError('Hiring request not found.', 404);
      const hr = snap.data();

      if (hr.singerUid !== String(singerUid)) {
        throw new AppError('You do not have permission to modify this enquiry.', 403);
      }

      if (status === 'Completed') {
        if (hr.status !== 'Accepted') {
          throw new AppError('Only Accepted bookings can be marked as completed.', 400);
        }
      } else if (status === 'Accepted' || status === 'Rejected') {
        if (hr.status !== 'Pending') {
          throw new AppError(`Only Pending enquiries can be ${status.toLowerCase()}.`, 400);
        }
      } else {
        throw new AppError('Invalid status transition.', 400);
      }

      const now = new Date().toISOString();
      const nextLog = [
        ...(Array.isArray(hr.auditLog) ? hr.auditLog : []),
        { action: `Singer marked as ${status}`, reason: rejectionReason || `${status} by singer`, at: now },
      ];
      const patch = {
        status,
        rejectionReason: status === 'Rejected' ? rejectionReason : hr.rejectionReason || null,
        auditLog: nextLog,
        updatedAt: now,
      };
      tx.update(reqRef, patch);
      return { id: snap.id, ...hr, ...patch };
    });

    const isAccepted = status === 'Accepted';
    const isCompleted = status === 'Completed';
    await notifSvc.createNotification({
      recipientUid: result.userUid,
      type: isAccepted ? 'booking_confirmed' : isCompleted ? 'booking_completed' : 'booking_rejected',
      title: isAccepted ? 'Booking Confirmed!' : isCompleted ? 'Show Completed' : 'Booking Request Declined',
      message: isAccepted
        ? `${result.singerName} accepted your request ${result.reference}.`
        : isCompleted
          ? `Your show with ${result.singerName} has been completed. You can now share your experience by writing a review.`
          : `${result.singerName} declined request ${result.reference}: ${rejectionReason || ''}`,
      link: isCompleted ? `/singers/${result.singerKey}#write-a-review` : `/user/requests/${result.id}`,
      dedupeKey: `hr_${status.toLowerCase()}_${result.id}`,
    });

    return result;
  }

  return { transitionBySinger };
}
