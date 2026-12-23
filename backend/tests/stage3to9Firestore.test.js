import assert from 'node:assert/strict';
import test from 'node:test';
import { createFirebaseHiringService } from '../src/services/firebaseHiringService.js';
import { createFirebaseNotificationService } from '../src/services/firebaseNotificationService.js';
import { createFirebaseReviewService } from '../src/services/firebaseReviewService.js';
import { createFirebaseSupportAdminService } from '../src/services/firebaseSupportAdminService.js';

function makeInMemoryDb(seed = {}) {
  const cols = new Map();
  for (const [k, v] of Object.entries(seed)) cols.set(k, new Map(Object.entries(v)));
  const getCol = (name) => {
    if (!cols.has(name)) cols.set(name, new Map());
    return cols.get(name);
  };
  let autoId = 1;
  const makeRef = (colName, id) => {
    const docId = id || `auto_${autoId++}`;
    return {
      id: String(docId),
      get: async () => {
        const val = getCol(colName).get(String(docId));
        return { exists: val !== undefined, id: String(docId), data: () => val };
      },
      set: async (data, opts) => {
        const cur = opts?.merge ? getCol(colName).get(String(docId)) || {} : {};
        getCol(colName).set(String(docId), { ...cur, ...data });
      },
      update: async (patch) => {
        const cur = getCol(colName).get(String(docId));
        getCol(colName).set(String(docId), { ...cur, ...patch });
      },
      delete: async () => getCol(colName).delete(String(docId)),
      collection: (sub) => makeCol(`${colName}/${docId}/${sub}`),
    };
  };
  const makeCol = (name) => ({
    doc: (id) => makeRef(name, id),
    where: (field, _op, val) => ({
      get: async () => {
        const docs = [...getCol(name).entries()]
          .filter(([, d]) => d[field] === val)
          .map(([id, d]) => ({ id, data: () => d }));
        return { docs };
      },
    }),
  });
  return {
    cols,
    collection: makeCol,
    runTransaction: async (fn) =>
      fn({
        get: (ref) => ref.get(),
        set: (ref, data) => ref.set(data),
        update: (ref, patch) => ref.update(patch),
      }),
  };
}

test('Stage 5 — Notification deduplication & favourite toggle', async () => {
  const db = makeInMemoryDb();
  const svc = createFirebaseNotificationService(() => db);
  const n1 = await svc.createNotification({ recipientUid: 'sh_2', type: 't', title: 'Hi', message: 'M', dedupeKey: 'k1' });
  const n2 = await svc.createNotification({ recipientUid: 'sh_2', type: 't', title: 'Hi', message: 'M', dedupeKey: 'k1' });
  assert.equal(n1.deduplicated, undefined);
  assert.equal(n2.deduplicated, true);

  const f1 = await svc.toggleFavourite('sh_2', '12');
  const f2 = await svc.toggleFavourite('sh_2', '12');
  assert.equal(f1.saved, true);
  assert.equal(f2.saved, false);
});

test('Stage 6 & 7 — Booking completion triggers Show Completed notification & unlocks single review', async () => {
  const db = makeInMemoryDb({
    hiringRequests: {
      '10': { userUid: 'sh_2', singerUid: 'sh_12', singerKey: '12', singerName: 'Raghav Live', reference: 'SH-10', status: 'Accepted', auditLog: [] },
    },
  });
  const hiring = createFirebaseHiringService(() => db);
  const reviews = createFirebaseReviewService(() => db);

  // Wrong singer blocked
  await assert.rejects(() => hiring.transitionBySinger({ requestId: '10', singerUid: 'sh_99', status: 'Completed' }), /permission/i);
  // Owner singer completes
  const completed = await hiring.transitionBySinger({ requestId: '10', singerUid: 'sh_12', status: 'Completed' });
  assert.equal(completed.status, 'Completed');
  // Duplicate completion blocked
  await assert.rejects(() => hiring.transitionBySinger({ requestId: '10', singerUid: 'sh_12', status: 'Completed' }), /Only Accepted/i);
  // Notification created
  assert.equal(db.cols.get('notifications').get('hr_completed_10').title, 'Show Completed');

  // Review allowed for owner user
  const rev = await reviews.submitReview({ userUid: 'sh_2', hiringRequestId: '10', rating: 5, comment: 'Amazing live show!' });
  assert.equal(rev.rating, 5);
  // Duplicate review blocked
  await assert.rejects(() => reviews.submitReview({ userUid: 'sh_2', hiringRequestId: '10', rating: 4, comment: 'Second try!' }), /already reviewed/i);
});

test('Stage 8 & 9 — Admin singer approval updates Custom Claims & support message ownership', async () => {
  const db = makeInMemoryDb({
    users: { sh_12: { legacyId: 12, role: 'singer', accountStatus: 'Active' } },
    singerProfiles: { sh_12: { approvalStatus: 'Pending Review' } },
    supportTickets: { '1': { userUid: 'sh_2', status: 'Open' } },
  });
  const claims = [];
  const auth = { setCustomUserClaims: async (uid, c) => claims.push({ uid, c }) };
  const svc = createFirebaseSupportAdminService({ dbGetter: () => db, authGetter: () => auth });

  const approved = await svc.approveOrRejectSinger({ singerUid: 'sh_12', adminUid: 'sh_1', approvalStatus: 'Approved' });
  assert.equal(approved.approvalStatus, 'Approved');
  assert.equal(claims[0].c.approvalStatus, 'Approved');

  await assert.rejects(() => svc.addSupportMessage({ ticketId: '1', senderUid: 'sh_99', senderRole: 'user', message: 'Hi' }), /Forbidden/i);
  const msg = await svc.addSupportMessage({ ticketId: '1', senderUid: 'sh_2', senderRole: 'user', message: 'Need help' });
  assert.equal(msg.message, 'Need help');
});
