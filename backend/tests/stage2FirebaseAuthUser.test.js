import assert from 'node:assert/strict';
import test from 'node:test';
import { createFirebaseUserService } from '../src/services/firebaseUserService.js';

function makeMockStore(seed = {}) {
  const store = {
    users: new Map(Object.entries(seed.users || {})),
    userSettings: new Map(Object.entries(seed.userSettings || {})),
  };
  const db = {
    collection: (name) => ({
      doc: (id) => ({
        get: async () => {
          const val = store[name]?.get(id);
          return { exists: val !== undefined, id, data: () => val };
        },
        update: async (patch) => {
          const cur = store[name].get(id);
          store[name].set(id, { ...cur, ...patch });
        },
        set: async (data, opts) => {
          const cur = opts?.merge ? store[name].get(id) || {} : {};
          store[name].set(id, { ...cur, ...data });
        },
      }),
    }),
  };
  const auth = {
    disabledCalls: [],
    claimsCalls: [],
    revokedCalls: [],
    updateUser: async (uid, data) => auth.disabledCalls.push({ uid, data }),
    setCustomUserClaims: async (uid, claims) => auth.claimsCalls.push({ uid, claims }),
    revokeRefreshTokens: async (uid) => auth.revokedCalls.push(uid),
  };
  return { store, db, auth };
}

test('Firebase User Service — getUserProfile merges users + userSettings', async () => {
  const { db, auth } = makeMockStore({
    users: { sh_2: { legacyId: 2, name: 'Aarav', email: 'a@b.com', mobile: '9999999999', city: 'Mumbai', role: 'user' } },
    userSettings: { sh_2: { preferredGenre: 'Sufi', bio: 'Music fan', emailNotifications: false, smsNotifications: true, marketingOptIn: true } },
  });
  const svc = createFirebaseUserService({ dbGetter: () => db, authGetter: () => auth });
  const profile = await svc.getUserProfile('sh_2');
  assert.equal(profile.id, 2);
  assert.equal(profile.name, 'Aarav');
  assert.equal(profile.preferredGenre, 'Sufi');
  assert.equal(profile.emailNotifications, false);
  assert.equal(profile.marketingOptIn, true);
});

test('Firebase User Service — updateUserProfile validates & persists partial updates', async () => {
  const { db, auth } = makeMockStore({
    users: { sh_2: { legacyId: 2, name: 'Aarav', email: 'a@b.com', mobile: '9999999999', city: 'Mumbai', role: 'user' } },
  });
  const svc = createFirebaseUserService({ dbGetter: () => db, authGetter: () => auth });
  await assert.rejects(() => svc.updateUserProfile('sh_2', { name: '' }), /required/i);
  const updated = await svc.updateUserProfile('sh_2', { city: 'Pune', preferredGenre: 'Ghazal', emailNotifications: false });
  assert.equal(updated.name, 'Aarav');
  assert.equal(updated.city, 'Pune');
  assert.equal(updated.preferredGenre, 'Ghazal');
  assert.equal(updated.emailNotifications, false);
});

test('Firebase User Service — deactivateUser suspends account & revokes tokens', async () => {
  const { store, db, auth } = makeMockStore({
    users: { sh_2: { legacyId: 2, name: 'Aarav', role: 'user', accountStatus: 'Active' } },
  });
  const svc = createFirebaseUserService({ dbGetter: () => db, authGetter: () => auth });
  await svc.deactivateUser('sh_2');
  assert.equal(store.users.get('sh_2').accountStatus, 'Suspended');
  assert.equal(auth.disabledCalls[0].data.disabled, true);
  assert.equal(auth.claimsCalls[0].claims.accountStatus, 'Suspended');
  assert.equal(auth.revokedCalls[0], 'sh_2');
});
