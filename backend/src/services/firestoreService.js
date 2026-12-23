import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { AppError } from '../utils/errors.js';

export const COLLECTIONS = Object.freeze({
  USERS: 'users',
  USER_SETTINGS: 'userSettings',
  SINGER_PROFILES: 'singerProfiles',
  SINGER_SERVICES: 'singerServices',
  SINGER_PORTFOLIO: 'singerPortfolio',
  SINGER_AVAILABILITY: 'singerAvailability',
  HIRING_REQUESTS: 'hiringRequests',
  PAYMENTS: 'payments',
  REVIEWS: 'reviews',
  NOTIFICATIONS: 'notifications',
  USER_FAVOURITES: 'userFavourites',
  SUPPORT_TICKETS: 'supportTickets',
  CATEGORIES: 'categories',
  PLATFORM_SETTINGS: 'platformSettings',
});

export function legacyIdToUid(legacyId) {
  if (legacyId === null || legacyId === undefined || legacyId === '') return null;
  const s = String(legacyId);
  return s.startsWith('sh_') ? s : `sh_${s}`;
}

export function uidToLegacyId(uid) {
  if (!uid) return null;
  const s = String(uid);
  if (!s.startsWith('sh_')) return null;
  const n = Number(s.slice(3));
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function createFirestoreService(dbGetter = getFirestoreDb) {
  const getDb = () => dbGetter();

  function getCollection(name) {
    return getDb().collection(name);
  }

  async function docExists(collectionName, docId) {
    const snap = await getCollection(collectionName).doc(String(docId)).get();
    return Boolean(snap.exists);
  }

  async function getDoc(collectionName, docId) {
    const snap = await getCollection(collectionName).doc(String(docId)).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...snap.data() };
  }

  async function setDoc(collectionName, docId, data, options = { merge: false }) {
    if (!docId) throw new AppError('Document ID is required.', 400);
    await getCollection(collectionName).doc(String(docId)).set(data, options);
    return { id: String(docId), ...data };
  }

  async function updateDoc(collectionName, docId, data) {
    if (!docId) throw new AppError('Document ID is required.', 400);
    await getCollection(collectionName).doc(String(docId)).update(data);
    return getDoc(collectionName, docId);
  }

  async function deleteDoc(collectionName, docId) {
    if (!docId) throw new AppError('Document ID is required.', 400);
    await getCollection(collectionName).doc(String(docId)).delete();
    return true;
  }

  async function queryDocs(collectionName, filters = [], options = {}) {
    let q = getCollection(collectionName);
    for (const [field, op, value] of filters) {
      q = q.where(field, op, value);
    }
    if (options.orderBy) {
      const [field, dir = 'asc'] = Array.isArray(options.orderBy)
        ? options.orderBy
        : [options.orderBy, 'asc'];
      q = q.orderBy(field, dir);
    }
    if (options.limit && Number.isInteger(options.limit) && options.limit > 0) {
      q = q.limit(options.limit);
    }
    const snap = await q.get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  async function runBatch(operations) {
    const db = getDb();
    const batch = db.batch();
    for (const op of operations) {
      const ref = db.collection(op.collection).doc(String(op.id));
      if (op.type === 'set') batch.set(ref, op.data, op.options || { merge: false });
      else if (op.type === 'update') batch.update(ref, op.data);
      else if (op.type === 'delete') batch.delete(ref);
      else throw new AppError(`Unsupported batch operation: ${op.type}`, 400);
    }
    await batch.commit();
    return operations.length;
  }

  async function runTransaction(fn) {
    return getDb().runTransaction(fn);
  }

  return {
    getCollection,
    docExists,
    getDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    queryDocs,
    runBatch,
    runTransaction,
  };
}
