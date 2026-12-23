import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { AppError } from '../utils/errors.js';
import { COLLECTIONS } from './firestoreService.js';

export function createFirebaseNotificationService(dbGetter = getFirestoreDb) {
  async function createNotification({ recipientUid, type, title, message, link = null, dedupeKey = null }) {
    const db = dbGetter();
    const col = db.collection(COLLECTIONS.NOTIFICATIONS);
    const docId = dedupeKey ? String(dedupeKey).replace(/\//g, '_') : col.doc().id;
    const ref = col.doc(docId);
    const snap = await ref.get();
    if (snap.exists) return { id: ref.id, ...snap.data(), deduplicated: true };

    const data = {
      recipientUid: String(recipientUid),
      type: String(type || 'system'),
      title: String(title || ''),
      message: String(message || ''),
      link,
      isRead: false,
      dedupeKey: dedupeKey || null,
      createdAt: new Date().toISOString(),
    };
    await ref.set(data);
    return { id: ref.id, ...data };
  }

  async function listNotifications(recipientUid) {
    const db = dbGetter();
    const snap = await db
      .collection(COLLECTIONS.NOTIFICATIONS)
      .where('recipientUid', '==', String(recipientUid))
      .get();
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  async function toggleFavourite(userUid, singerKey) {
    const db = dbGetter();
    const docId = `${userUid}_${singerKey}`;
    const ref = db.collection(COLLECTIONS.USER_FAVOURITES).doc(docId);
    const snap = await ref.get();
    if (snap.exists) {
      await ref.delete();
      return { saved: false, id: docId };
    }
    const data = {
      userUid: String(userUid),
      singerKey: String(singerKey),
      createdAt: new Date().toISOString(),
    };
    await ref.set(data);
    return { saved: true, id: docId, ...data };
  }

  async function markNotificationRead(recipientUid, id) {
    const db = dbGetter();
    const ref = db.collection(COLLECTIONS.NOTIFICATIONS).doc(String(id));
    const snap = await ref.get();
    if (!snap.exists) throw new AppError('Notification not found.', 404);
    if (snap.data().recipientUid !== String(recipientUid)) {
      throw new AppError('Forbidden.', 403);
    }
    await ref.update({ isRead: true });
    return { id: ref.id, ...snap.data(), isRead: true };
  }

  return { createNotification, listNotifications, markNotificationRead, toggleFavourite };
}
