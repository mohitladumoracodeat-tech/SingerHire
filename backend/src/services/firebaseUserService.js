import { getFirebaseAuth, getFirestoreDb } from '../config/firebaseAdmin.js';
import { AppError } from '../utils/errors.js';
import { COLLECTIONS } from './firestoreService.js';
import { compressImageOrPassthrough } from './imageCompressionService.js';

export function createFirebaseUserService({
  dbGetter = getFirestoreDb,
  authGetter = getFirebaseAuth,
} = {}) {
  async function getUserProfile(uid) {
    if (!uid) throw new AppError('User UID is required.', 400);
    const db = dbGetter();
    const [uSnap, usSnap] = await Promise.all([
      db.collection(COLLECTIONS.USERS).doc(String(uid)).get(),
      db.collection(COLLECTIONS.USER_SETTINGS).doc(String(uid)).get(),
    ]);
    if (!uSnap.exists) throw new AppError('User not found.', 404);
    const u = uSnap.data();
    const us = usSnap.exists ? usSnap.data() : {};
    return {
      id: u.legacyId ?? uSnap.id,
      uid: uSnap.id,
      name: u.name || '',
      email: u.email || '',
      mobile: u.mobile || '',
      city: u.city || '',
      preferredGenre: us.preferredGenre || 'Bollywood',
      bio: us.bio || '',
      photoUrl: us.photoUrl || '',
      emailNotifications: us.emailNotifications !== false,
      smsNotifications: us.smsNotifications !== false,
      marketingOptIn: Boolean(us.marketingOptIn),
    };
  }

  async function updateUserProfile(uid, payload = {}) {
    if (!uid) throw new AppError('User UID is required.', 400);
    const db = dbGetter();
    const uRef = db.collection(COLLECTIONS.USERS).doc(String(uid));
    const usRef = db.collection(COLLECTIONS.USER_SETTINGS).doc(String(uid));

    const [uSnap, usSnap] = await Promise.all([uRef.get(), usRef.get()]);
    if (!uSnap.exists) throw new AppError('User not found.', 404);

    const exU = uSnap.data();
    const exUs = usSnap.exists ? usSnap.data() : {};

    const name =
      payload.name !== undefined ? String(payload.name || '').trim() : exU.name || '';
    const city =
      payload.city !== undefined ? String(payload.city || '').trim() : exU.city || '';
    if (!name || !city) {
      throw new AppError('Name and city are required.', 400);
    }

    const now = new Date().toISOString();
    const preferredGenre =
      payload.preferredGenre !== undefined
        ? String(payload.preferredGenre || 'Bollywood').trim()
        : exUs.preferredGenre || 'Bollywood';
    const bio =
      payload.bio !== undefined
        ? String(payload.bio || '').trim() || null
        : exUs.bio || null;
    const photoUrl =
      payload.photoUrl !== undefined
        ? await compressImageOrPassthrough(payload.photoUrl, 'profile')
        : exUs.photoUrl || null;
    const emailNotifications =
      payload.emailNotifications !== undefined
        ? payload.emailNotifications !== false
        : exUs.emailNotifications !== false;
    const smsNotifications =
      payload.smsNotifications !== undefined
        ? payload.smsNotifications !== false
        : exUs.smsNotifications !== false;
    const marketingOptIn =
      payload.marketingOptIn !== undefined
        ? Boolean(payload.marketingOptIn)
        : Boolean(exUs.marketingOptIn);

    await uRef.update({ name, city, updatedAt: now });
    await usRef.set(
      {
        userUid: String(uid),
        legacyUserId: exU.legacyId ?? null,
        preferredGenre,
        bio,
        photoUrl,
        emailNotifications,
        smsNotifications,
        marketingOptIn,
        updatedAt: now,
      },
      { merge: true }
    );

    return getUserProfile(uid);
  }

  async function deactivateUser(uid) {
    if (!uid) throw new AppError('User UID is required.', 400);
    const db = dbGetter();
    const auth = authGetter();
    const uRef = db.collection(COLLECTIONS.USERS).doc(String(uid));
    const uSnap = await uRef.get();
    if (!uSnap.exists) throw new AppError('User not found.', 404);

    const u = uSnap.data();
    await uRef.update({ accountStatus: 'Suspended', updatedAt: new Date().toISOString() });
    await auth.updateUser(String(uid), { disabled: true });
    await auth.setCustomUserClaims(String(uid), {
      role: u.role,
      legacyId: u.legacyId ?? null,
      accountStatus: 'Suspended',
      approvalStatus: null,
    });
    await auth.revokeRefreshTokens(String(uid));
    return { ok: true };
  }

  return {
    getUserProfile,
    updateUserProfile,
    deactivateUser,
  };
}
