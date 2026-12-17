import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { signAuthToken } from '../src/utils/jwt.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_platform_suite';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

function createPlatformMockPool() {
  const users = [
    { id: 1, name: 'User One', email: 'u1@test.com', mobile: '9000000101', role: 'user', city: 'Mumbai', account_status: 'Active', created_at: new Date() },
    { id: 2, name: 'User Two', email: 'u2@test.com', mobile: '9000000102', role: 'user', city: 'Delhi', account_status: 'Active', created_at: new Date() },
    { id: 3, name: 'Approved Singer', email: 's1@test.com', mobile: '9000000103', role: 'singer', city: 'Mumbai', account_status: 'Active', stage_name: 'Asha Live', approval_status: 'Approved', created_at: new Date() },
    { id: 4, name: 'Admin', email: 'adm@test.com', mobile: '9000000104', role: 'admin', city: 'Delhi', account_status: 'Active', created_at: new Date() },
  ];

  const singerProfiles = [
    { id: 1, user_id: 3, stage_name: 'Asha Live', primary_genre: 'Bollywood', additional_genres: '[]', languages: '["Hindi"]', performance_type: 'Solo', experience_years: 5, bio: 'Bio', location: 'Mumbai', social_link: '', event_types: '["Wedding"]', starting_price: 25000, pricing_unit: 'Per Event', service_description: '', approval_status: 'Approved' },
  ];
  const availability = [];
  const requests = [
    { id: 10, reference: 'SH-10', user_id: 1, singer_user_id: 3, singer_key: '3', singer_name: 'Asha Live', singer_city: 'Mumbai', event_type: 'Wedding', event_date: '2027-10-10', venue_name: 'V1', city: 'Mumbai', contact_details: 'U1', status: 'Pending', audit_log: '[]', created_at: new Date(), updated_at: new Date() },
    { id: 11, reference: 'SH-11', user_id: 2, singer_user_id: 3, singer_key: '3', singer_name: 'Asha Live', singer_city: 'Mumbai', event_type: 'Corporate', event_date: '2027-10-10', venue_name: 'V2', city: 'Mumbai', contact_details: 'U2', status: 'Pending', audit_log: '[]', created_at: new Date(), updated_at: new Date() },
    { id: 12, reference: 'SH-12', user_id: 1, singer_user_id: 3, singer_key: '3', singer_name: 'Asha Live', singer_city: 'Mumbai', event_type: 'Concert', event_date: '2027-11-12', venue_name: 'V3', city: 'Mumbai', contact_details: 'U1', status: 'Completed', audit_log: '[]', created_at: new Date(), updated_at: new Date() },
  ];
  const reviews = [];
  const favourites = [];
  const tickets = [];
  const ticketMsgs = [];
  const notifications = [];
  let nextReviewId = 1;
  let nextTicketId = 1;

  const queryHandler = async (sql, params = []) => {
    const q = sql.replace(/\s+/g, ' ').trim();
    if (q.startsWith('SELECT id FROM revoked_tokens')) return [[]];
    if (q.includes('FROM users u LEFT JOIN singer_profiles sp') && q.includes('WHERE u.id = ?')) {
      const u = users.find((x) => x.id === Number(params[0]));
      return [u ? [u] : []];
    }
    if (q.startsWith('SELECT * FROM hiring_requests WHERE id = ?')) {
      const r = requests.find((x) => x.id === Number(params[0]));
      return [r ? [r] : []];
    }
    if (q.startsWith('SELECT id FROM singer_availability')) {
      const b = availability.find((a) => a.singer_user_id === Number(params[0]) && a.event_date === params[1] && a.status === 'Blocked');
      return [b ? [b] : []];
    }
    if (q.includes("AND status = 'Accepted' AND id <> ?")) {
      const [sId, , dateStr, reqId] = params;
      const c = requests.filter((r) => Number(r.singer_user_id) === Number(sId) && r.event_date === dateStr && r.status === 'Accepted' && r.id !== Number(reqId));
      return [c];
    }
    if (q.startsWith('UPDATE hiring_requests SET status = ?, rejection_reason = ?')) {
      const [status, rej, note, log, id] = params;
      const r = requests.find((x) => x.id === Number(id));
      if (r) { r.status = status; r.rejection_reason = rej; r.singer_note = note; r.audit_log = log; }
      return [{ affectedRows: r ? 1 : 0 }];
    }
    if (q.startsWith('INSERT IGNORE INTO notifications')) {
      notifications.push({ id: notifications.length + 1, recipient_user_id: params[0], type: params[1], title: params[2], message: params[3], is_read: 0 });
      return [{ insertId: notifications.length }];
    }
    if (q.startsWith('SELECT id, type, title, message, link, is_read, created_at FROM notifications')) {
      return [notifications.filter((n) => n.recipient_user_id === Number(params[0]))];
    }
    if (q.startsWith('SELECT id FROM reviews WHERE hiring_request_id = ?')) {
      return [reviews.filter((r) => r.hiring_request_id === Number(params[0]) && r.user_id === Number(params[1]))];
    }
    if (q.startsWith('INSERT INTO reviews')) {
      const row = { id: nextReviewId++, hiring_request_id: params[0], user_id: params[1], singer_user_id: params[2], singer_key: params[3], rating: params[4], comment: params[5], moderation_status: 'Visible', created_at: new Date() };
      reviews.push(row);
      return [{ insertId: row.id }];
    }
    if (q.startsWith('SELECT * FROM reviews WHERE id = ?')) {
      const r = reviews.find((x) => x.id === Number(params[0]));
      return [r ? [r] : []];
    }
    if (q.startsWith('SELECT id FROM user_favourites')) {
      return [favourites.filter((f) => f.user_id === Number(params[0]) && f.singer_key === params[1])];
    }
    if (q.startsWith('INSERT INTO user_favourites')) {
      favourites.push({ id: favourites.length + 1, user_id: params[0], singer_key: params[1] });
      return [{ insertId: favourites.length }];
    }
    if (q.startsWith('SELECT singer_key FROM user_favourites')) {
      return [favourites.filter((f) => f.user_id === Number(params[0]))];
    }
    if (q.startsWith('INSERT INTO support_tickets')) {
      const row = { id: nextTicketId++, reference: params[0], user_id: params[1], user_role: params[2], category: params[3], subject: params[4], priority: params[5], status: 'Open' };
      tickets.push(row);
      return [{ insertId: row.id }];
    }
    if (q.startsWith('INSERT INTO support_ticket_messages')) {
      ticketMsgs.push({ id: ticketMsgs.length + 1, ticket_id: params[0], sender_user_id: params[1], sender_role: params[2], message: params[3] });
      return [{ insertId: ticketMsgs.length }];
    }
    if (q.startsWith('SELECT * FROM support_tickets WHERE id = ?')) {
      const t = tickets.find((x) => x.id === Number(params[0]));
      return [t ? [t] : []];
    }
    if (q.startsWith('UPDATE users SET city = ?')) {
      return [{ affectedRows: 1 }];
    }
    if (q.startsWith('UPDATE singer_profiles SET stage_name = ?')) {
      const sp = singerProfiles.find((p) => p.user_id === Number(params[13]));
      if (sp) sp.stage_name = params[0];
      return [{ affectedRows: 1 }];
    }
    throw new Error(`Unhandled SQL in platformModules test: ${q}`);
  };

  return {
    pool: {
      query: queryHandler,
      async getConnection() {
        return {
          query: queryHandler,
          async beginTransaction() {},
          async commit() {},
          async rollback() {},
          release() {},
        };
      },
    },
    users,
    singerProfiles,
  };
}

test('Platform Modules — Double Booking, Review Eligibility, Favourites & Support Ownership', async () => {
  const { pool, users, singerProfiles } = createPlatformMockPool();
  const app = createApp({ dbPoolGetter: () => pool });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
  const tokens = Object.fromEntries(users.map((u) => [u.id, signAuthToken(u).token]));

  try {
    // 1. Singer accepts request 10 on 2027-10-10 -> 200 + notification created for User 1
    const accept10 = await fetch(`${baseUrl}/hiring-requests/10/singer-action`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[3]}` },
      body: JSON.stringify({ status: 'Accepted' }),
    });
    assert.equal(accept10.status, 200);

    // 2. Singer tries to accept request 11 on SAME date 2027-10-10 -> 409 Double-booking conflict
    const accept11 = await fetch(`${baseUrl}/hiring-requests/11/singer-action`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[3]}` },
      body: JSON.stringify({ status: 'Accepted' }),
    });
    assert.equal(accept11.status, 409);

    // 3. User 1 has notification from Singer acceptance
    const notifRes = await (await fetch(`${baseUrl}/notifications`, { headers: { Authorization: `Bearer ${tokens[1]}` } })).json();
    assert.equal(notifRes.notifications.length, 1);

    // 4. Review eligibility: Pending/Accepted booking 10 rejected (400); User 2 reviewing User 1's Completed booking 12 rejected (403); User 1 reviewing Completed booking 12 succeeds (201) & duplicate rejected (409)
    const revAccepted = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[1]}` },
      body: JSON.stringify({ hiringRequestId: 10, rating: 5, comment: 'Great singer!' }),
    });
    assert.equal(revAccepted.status, 400);

    const revForeign = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[2]}` },
      body: JSON.stringify({ hiringRequestId: 12, rating: 5, comment: 'Not my booking' }),
    });
    assert.equal(revForeign.status, 403);

    const revOk = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[1]}` },
      body: JSON.stringify({ hiringRequestId: 12, rating: 5, comment: 'Amazing live show!' }),
    });
    assert.equal(revOk.status, 201);

    const revDup = await fetch(`${baseUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[1]}` },
      body: JSON.stringify({ hiringRequestId: 12, rating: 4, comment: 'Duplicate attempt' }),
    });
    assert.equal(revDup.status, 409);

    // 5. Favourites toggle scoped to user
    const favRes = await fetch(`${baseUrl}/user/favourites/aarav-mehta/toggle`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens[1]}` },
    });
    assert.equal(favRes.status, 200);
    const favJson = await favRes.json();
    assert.deepEqual(favJson.favouriteIds, ['aarav-mehta']);

    // 6. Support ticket ownership: User 1 creates ticket, User 2 blocked (403)
    const tktRes = await fetch(`${baseUrl}/support`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[1]}` },
      body: JSON.stringify({ subject: 'Billing help', message: 'Need invoice copy' }),
    });
    assert.equal(tktRes.status, 201);
    const tktJson = await tktRes.json();

    const tktForeign = await fetch(`${baseUrl}/support/${tktJson.ticket.id}`, {
      headers: { Authorization: `Bearer ${tokens[2]}` },
    });
    assert.equal(tktForeign.status, 403);

    // 7. Singer profile update cannot tamper with approval_status
    await fetch(`${baseUrl}/singer/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[3]}` },
      body: JSON.stringify({ stageName: 'Asha Updated', city: 'Mumbai', approval_status: 'Rejected' }),
    });
    assert.equal(singerProfiles[0].approval_status, 'Approved');

    // 8. Admin routes reject non-admin (403)
    const userAdminDash = await fetch(`${baseUrl}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${tokens[1]}` },
    });
    assert.equal(userAdminDash.status, 403);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
