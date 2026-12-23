import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { AppError } from '../utils/errors.js';
import { COLLECTIONS } from './firestoreService.js';
import { compressImageOrPassthrough } from './imageCompressionService.js';

export function createFirebaseSingerService(dbGetter = getFirestoreDb) {
  async function listPublicSingers() {
    const db = dbGetter();
    const [spSnap, usersSnap, usSnap, revSnap] = await Promise.all([
      db.collection(COLLECTIONS.SINGER_PROFILES).where('approvalStatus', '==', 'Approved').get(),
      db.collection(COLLECTIONS.USERS).where('role', '==', 'singer').get(),
      db.collection(COLLECTIONS.USER_SETTINGS).get(),
      db.collection(COLLECTIONS.REVIEWS).where('moderationStatus', '==', 'Visible').get(),
    ]);

    const usersById = new Map(usersSnap.docs.map((d) => [d.id, d.data()]));
    const usById = new Map(usSnap.docs.map((d) => [d.id, d.data()]));
    const ratingStats = new Map();
    for (const d of revSnap.docs) {
      const r = d.data();
      const key = r.singerUid || (r.singerKey ? `sh_${r.singerKey}` : null);
      if (!key) continue;
      const cur = ratingStats.get(key) || { sum: 0, count: 0 };
      cur.sum += Number(r.rating || 0);
      cur.count += 1;
      ratingStats.set(key, cur);
    }

    return spSnap.docs
      .map((d) => {
        const sp = d.data();
        const u = usersById.get(d.id);
        if (!u || u.accountStatus !== 'Active') return null;
        const us = usById.get(d.id) || {};
        const stats = ratingStats.get(d.id) || { sum: 0, count: 0 };
        const avg = stats.count > 0 ? Number((stats.sum / stats.count).toFixed(1)) : 0;
        const photoUrl = us.photoUrl || '';
        return {
          id: String(u.legacyId ?? d.id),
          uid: d.id,
          userId: u.legacyId ?? d.id,
          name: sp.stageName || u.name || '',
          stageName: sp.stageName || u.name || '',
          city: u.city || '',
          genres: [sp.primaryGenre, ...(sp.additionalGenres || [])].filter(Boolean),
          languages: sp.languages || [],
          performanceType: sp.performanceType || 'Solo',
          experience: Number(sp.experienceYears || 0),
          bio: sp.bio || '',
          location: sp.location || '',
          socialLink: sp.socialLink || '',
          eventTypes: sp.eventTypes || [],
          startingPrice: Number(sp.startingPrice || 0),
          pricingUnit: sp.pricingUnit || 'Per Event',
          serviceDescription: sp.serviceDescription || '',
          photoUrl,
          avatar: photoUrl,
          image: photoUrl,
          coverUrl: sp.coverUrl || '',
          verified: true,
          rating: avg,
          reviewCount: stats.count,
        };
      })
      .filter(Boolean);
  }

  async function saveSingerProfile(singerUid, payload = {}) {
    const db = dbGetter();
    const spRef = db.collection(COLLECTIONS.SINGER_PROFILES).doc(String(singerUid));
    const snap = await spRef.get();
    if (!snap.exists) throw new AppError('Singer profile not found.', 404);
    const cur = snap.data();

    const coverUrl =
      payload.coverUrl !== undefined
        ? await compressImageOrPassthrough(payload.coverUrl, 'cover')
        : cur.coverUrl || null;

    const patch = {
      stageName: payload.stageName !== undefined ? String(payload.stageName).trim() : cur.stageName,
      bio: payload.bio !== undefined ? String(payload.bio) : cur.bio,
      location: payload.location !== undefined ? String(payload.location) : cur.location,
      coverUrl,
      instruments: payload.instruments !== undefined ? payload.instruments : cur.instruments,
      performanceStyles:
        payload.performanceStyles !== undefined ? payload.performanceStyles : cur.performanceStyles,
      specialSkills: payload.specialSkills !== undefined ? payload.specialSkills : cur.specialSkills,
      musicLink: payload.musicLink !== undefined ? payload.musicLink : cur.musicLink,
      videoLink: payload.videoLink !== undefined ? payload.videoLink : cur.videoLink,
      updatedAt: new Date().toISOString(),
    };
    await spRef.update(patch);
    return { id: singerUid, ...cur, ...patch };
  }

  async function listSingerServices(singerUid) {
    const db = dbGetter();
    const snap = await db
      .collection(COLLECTIONS.SINGER_SERVICES)
      .where('singerUid', '==', String(singerUid))
      .get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  async function listSingerPortfolio(singerUid) {
    const db = dbGetter();
    const snap = await db
      .collection(COLLECTIONS.SINGER_PORTFOLIO)
      .where('singerUid', '==', String(singerUid))
      .get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  async function setAvailabilityDate(singerUid, eventDate, status, note = '') {
    const db = dbGetter();
    const docId = `${singerUid}_${String(eventDate).slice(0, 10)}`;
    const data = {
      singerUid: String(singerUid),
      eventDate: String(eventDate).slice(0, 10),
      status: status === 'Blocked' ? 'Blocked' : 'Available',
      note: String(note || '').trim(),
      updatedAt: new Date().toISOString(),
    };
    await db.collection(COLLECTIONS.SINGER_AVAILABILITY).doc(docId).set(data, { merge: true });
    return { id: docId, ...data };
  }

  return {
    listPublicSingers,
    saveSingerProfile,
    listSingerServices,
    listSingerPortfolio,
    setAvailabilityDate,
  };
}
