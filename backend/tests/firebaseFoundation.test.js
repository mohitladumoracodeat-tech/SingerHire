import assert from 'node:assert/strict';
import test from 'node:test';
import { createFirebaseAuthMiddleware } from '../src/middleware/firebaseAuth.js';
import {
  COLLECTIONS,
  createFirestoreService,
  legacyIdToUid,
  uidToLegacyId,
} from '../src/services/firestoreService.js';

function makeRes() {
  return {};
}

async function runMw(mw, req) {
  return new Promise((resolve) => {
    mw(req, makeRes(), (err) => resolve(err || null));
  });
}

function makeMockAuth(behavior) {
  return () => ({
    verifyIdToken: async (token, checkRevoked) => behavior(token, checkRevoked),
  });
}

test('Firebase Auth Middleware — missing token returns 401', async () => {
  const { authenticateFirebase } = createFirebaseAuthMiddleware(makeMockAuth(() => ({})));
  const err = await runMw(authenticateFirebase, { headers: {} });
  assert.equal(err.statusCode, 401);
});

test('Firebase Auth Middleware — invalid token returns 401', async () => {
  const { authenticateFirebase } = createFirebaseAuthMiddleware(
    makeMockAuth(() => {
      throw Object.assign(new Error('bad token'), { code: 'auth/argument-error' });
    })
  );
  const err = await runMw(authenticateFirebase, { headers: { authorization: 'Bearer invalid' } });
  assert.equal(err.statusCode, 401);
});

test('Firebase Auth Middleware — expired token returns 401', async () => {
  const { authenticateFirebase } = createFirebaseAuthMiddleware(
    makeMockAuth(() => {
      throw Object.assign(new Error('expired'), { code: 'auth/id-token-expired' });
    })
  );
  const err = await runMw(authenticateFirebase, { headers: { authorization: 'Bearer exp' } });
  assert.equal(err.statusCode, 401);
  assert.match(err.message, /expired/i);
});

test('Firebase Auth Middleware — missing/invalid role returns 403', async () => {
  const { authenticateFirebase } = createFirebaseAuthMiddleware(
    makeMockAuth(() => ({ uid: 'sh_1', email: 'a@b.com', role: 'superadmin' }))
  );
  const err = await runMw(authenticateFirebase, { headers: { authorization: 'Bearer tok' } });
  assert.equal(err.statusCode, 403);
});

test('Firebase Auth Middleware — valid admin, singer, user tokens & role checks', async () => {
  const {
    authenticateFirebase,
    requireActiveAccount,
    authorizeRoles,
    authorizeApprovedSinger,
  } = createFirebaseAuthMiddleware(
    makeMockAuth((token) => {
      if (token === 'admin') return { uid: 'sh_1', email: 'admin@test.com', role: 'admin', accountStatus: 'Active' };
      if (token === 'singer_ok') return { uid: 'sh_2', email: 's@test.com', role: 'singer', accountStatus: 'Active', approvalStatus: 'Approved' };
      if (token === 'singer_pend') return { uid: 'sh_3', email: 'p@test.com', role: 'singer', accountStatus: 'Active', approvalStatus: 'Pending Review' };
      if (token === 'user_disabled') return { uid: 'sh_4', email: 'u@test.com', role: 'user', accountStatus: 'Suspended' };
      return { uid: 'sh_5', email: 'u2@test.com', role: 'user', accountStatus: 'Active' };
    })
  );

  // Admin
  const reqAdmin = { headers: { authorization: 'Bearer admin' }, body: { role: 'user' } };
  assert.equal(await runMw(authenticateFirebase, reqAdmin), null);
  assert.equal(reqAdmin.auth.role, 'admin');
  assert.equal(await runMw(authorizeRoles('admin'), reqAdmin), null);
  assert.equal((await runMw(authorizeRoles('user'), reqAdmin)).statusCode, 403);

  // Approved singer
  const reqSinger = { headers: { authorization: 'Bearer singer_ok' } };
  assert.equal(await runMw(authenticateFirebase, reqSinger), null);
  assert.equal(await runMw(authorizeApprovedSinger, reqSinger), null);

  // Pending singer blocked
  const reqPend = { headers: { authorization: 'Bearer singer_pend' } };
  assert.equal(await runMw(authenticateFirebase, reqPend), null);
  assert.equal((await runMw(authorizeApprovedSinger, reqPend)).statusCode, 403);

  // Disabled user blocked
  const reqDis = { headers: { authorization: 'Bearer user_disabled' } };
  assert.equal(await runMw(authenticateFirebase, reqDis), null);
  assert.equal((await runMw(requireActiveAccount, reqDis)).statusCode, 403);
});

test('Legacy UID helpers & Firestore helper error handling', async () => {
  assert.equal(legacyIdToUid(12), 'sh_12');
  assert.equal(legacyIdToUid('sh_12'), 'sh_12');
  assert.equal(uidToLegacyId('sh_12'), 12);
  assert.equal(uidToLegacyId('other'), null);
  assert.equal(COLLECTIONS.USERS, 'users');

  const fsSvc = createFirestoreService(() => ({
    collection: () => ({
      doc: () => ({
        get: async () => ({ exists: false }),
        set: async () => {},
        update: async () => {},
        delete: async () => {},
      }),
    }),
  }));

  assert.equal(await fsSvc.docExists('users', 'sh_99'), false);
  assert.equal(await fsSvc.getDoc('users', 'sh_99'), null);
  await assert.rejects(() => fsSvc.setDoc('users', '', { a: 1 }), /Document ID is required/);
});
