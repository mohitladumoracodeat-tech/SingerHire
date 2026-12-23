import fs from 'fs';
import path from 'path';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

let firebaseApp = null;
let firestoreDb = null;
let firebaseAuth = null;

function resolveServiceAccount() {
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (inlineJson && inlineJson.trim()) {
    return JSON.parse(inlineJson);
  }

  const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!keyPath || !keyPath.trim()) {
    return null;
  }

  const resolved = path.isAbsolute(keyPath)
    ? keyPath
    : path.resolve(process.cwd(), keyPath);

  if (!fs.existsSync(resolved)) {
    throw new Error(`Firebase service account file not found at: ${resolved}`);
  }
  return JSON.parse(fs.readFileSync(resolved, 'utf8'));
}

export function isFirebaseAdminConfigured() {
  return Boolean(
    (process.env.FIREBASE_SERVICE_ACCOUNT_JSON &&
      process.env.FIREBASE_SERVICE_ACCOUNT_JSON.trim()) ||
      (process.env.FIREBASE_SERVICE_ACCOUNT_PATH &&
        process.env.FIREBASE_SERVICE_ACCOUNT_PATH.trim())
  );
}

export function initFirebaseAdmin() {
  if (firebaseApp) {
    return { app: firebaseApp, db: firestoreDb, auth: firebaseAuth };
  }

  const serviceAccount = resolveServiceAccount();
  if (!serviceAccount) {
    throw new Error(
      'Firebase Admin SDK is not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON in backend/.env.'
    );
  }

  firebaseApp =
    getApps().length > 0
      ? getApp()
      : initializeApp({
          credential: cert(serviceAccount),
          projectId: process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id,
        });

  firestoreDb = getFirestore(firebaseApp);
  firebaseAuth = getAuth(firebaseApp);

  return { app: firebaseApp, db: firestoreDb, auth: firebaseAuth };
}

export function getFirestoreDb() {
  if (!firestoreDb) initFirebaseAdmin();
  return firestoreDb;
}

export function getFirebaseAuth() {
  if (!firebaseAuth) initFirebaseAdmin();
  return firebaseAuth;
}
