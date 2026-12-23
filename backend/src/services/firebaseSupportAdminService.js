import { getFirebaseAuth, getFirestoreDb } from '../config/firebaseAdmin.js';
import { AppError } from '../utils/errors.js';
import { COLLECTIONS } from './firestoreService.js';

export function createFirebaseSupportAdminService({
  dbGetter = getFirestoreDb,
  authGetter = getFirebaseAuth,
} = {}) {
  async function approveOrRejectSinger({ singerUid, adminUid, approvalStatus, reason = '' }) {
    const allowed = new Set(['Approved', 'Rejected', 'Changes Requested', 'Suspended']);
    if (!allowed.has(approvalStatus)) {
      throw new AppError('Invalid approval status.', 400);
    }

    const db = dbGetter();
    const auth = authGetter();
    const spRef = db.collection(COLLECTIONS.SINGER_PROFILES).doc(String(singerUid));
    const uRef = db.collection(COLLECTIONS.USERS).doc(String(singerUid));

    const [spSnap, uSnap] = await Promise.all([spRef.get(), uRef.get()]);
    if (!spSnap.exists || !uSnap.exists) throw new AppError('Singer not found.', 404);
    const u = uSnap.data();

    const now = new Date().toISOString();
    await spRef.update({
      approvalStatus,
      reviewReason: reason || null,
      reviewedByUid: String(adminUid),
      reviewedAt: now,
      updatedAt: now,
    });

    await auth.setCustomUserClaims(String(singerUid), {
      role: u.role,
      legacyId: u.legacyId ?? null,
      accountStatus: u.accountStatus || 'Active',
      approvalStatus,
    });

    return { uid: singerUid, approvalStatus, reviewReason: reason || null, reviewedAt: now };
  }

  async function addSupportMessage({ ticketId, senderUid, senderRole, message }) {
    const text = String(message || '').trim();
    if (!text) throw new AppError('Message is required.', 400);
    const db = dbGetter();
    const ticketRef = db.collection(COLLECTIONS.SUPPORT_TICKETS).doc(String(ticketId));
    const tSnap = await ticketRef.get();
    if (!tSnap.exists) throw new AppError('Support ticket not found.', 404);
    const t = tSnap.data();
    if (senderRole !== 'admin' && t.userUid !== String(senderUid)) {
      throw new AppError('Forbidden.', 403);
    }
    const msgRef = ticketRef.collection('messages').doc();
    const data = {
      ticketId: String(ticketId),
      senderUid: String(senderUid),
      senderRole,
      message: text,
      createdAt: new Date().toISOString(),
    };
    await msgRef.set(data);
    return { id: msgRef.id, ...data };
  }

  return { approveOrRejectSinger, addSupportMessage };
}
