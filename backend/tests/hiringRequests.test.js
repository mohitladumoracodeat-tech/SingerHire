import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { signAuthToken } from '../src/utils/jwt.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_hiring_suite';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

function createMockHiringPool() {
  const users = [
    {
      id: 1,
      name: 'User One',
      email: 'u1@example.com',
      mobile: '9000000001',
      role: 'user',
      city: 'Mumbai',
      account_status: 'Active',
      stage_name: null,
      approval_status: null,
    },
    {
      id: 2,
      name: 'User Two',
      email: 'u2@example.com',
      mobile: '9000000002',
      role: 'user',
      city: 'Pune',
      account_status: 'Active',
      stage_name: null,
      approval_status: null,
    },
    {
      id: 3,
      name: 'Pending Singer',
      email: 'ps@example.com',
      mobile: '9000000003',
      role: 'singer',
      city: 'Delhi',
      account_status: 'Active',
      stage_name: 'Pending Stage',
      approval_status: 'Pending Review',
    },
    {
      id: 4,
      name: 'Approved Singer',
      email: 'as@example.com',
      mobile: '9000000004',
      role: 'singer',
      city: 'Mumbai',
      account_status: 'Active',
      stage_name: 'Approved Stage',
      approval_status: 'Approved',
    },
    {
      id: 5,
      name: 'Other Approved Singer',
      email: 'oas@example.com',
      mobile: '9000000005',
      role: 'singer',
      city: 'Jaipur',
      account_status: 'Active',
      stage_name: 'Other Stage',
      approval_status: 'Approved',
    },
    {
      id: 6,
      name: 'Admin User',
      email: 'admin@example.com',
      mobile: '9000000006',
      role: 'admin',
      city: 'Mumbai',
      account_status: 'Active',
      stage_name: null,
      approval_status: null,
    },
  ];

  const requests = [];
  let nextReqId = 1;

  const pool = {
    async query(sql, params = []) {
      const q = sql.replace(/\s+/g, ' ').trim();

      if (q.startsWith('SELECT id FROM revoked_tokens')) {
        return [[]];
      }

      if (q.includes('FROM users u LEFT JOIN singer_profiles sp')) {
        if (q.includes("u.role = 'singer'")) {
          const id = Number(params[0]);
          const found = users.find((u) => u.id === id && u.role === 'singer');
          return [found ? [found] : []];
        }
        const id = Number(params[0]);
        const found = users.find((u) => u.id === id);
        return [found ? [found] : []];
      }

      if (q.startsWith('INSERT INTO hiring_requests')) {
        const row = {
          id: nextReqId++,
          reference: params[0],
          user_id: params[1],
          singer_user_id: params[2],
          singer_key: params[3],
          singer_name: params[4],
          singer_city: params[5],
          event_type: params[6],
          event_date: params[7],
          start_time: params[8],
          duration: params[9],
          venue_name: params[10],
          city: params[11],
          venue_address: params[12],
          expected_audience: params[13],
          budget_range: params[14],
          required_language: params[15],
          special_requirements: params[16],
          contact_details: params[17],
          status: 'Pending',
          cancellation_reason: null,
          rejection_reason: null,
          singer_note: null,
          admin_reason: null,
          audit_log: params[18],
          created_at: new Date(),
          updated_at: new Date(),
        };
        requests.unshift(row);
        return [{ insertId: row.id }];
      }

      if (q === 'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1') {
        const found = requests.find((r) => r.id === Number(params[0]));
        return [found ? [found] : []];
      }

      if (q.startsWith('SELECT * FROM hiring_requests WHERE user_id = ?')) {
        return [requests.filter((r) => r.user_id === Number(params[0]))];
      }

      if (q.startsWith('SELECT * FROM hiring_requests WHERE singer_user_id = ?')) {
        return [
          requests.filter(
            (r) =>
              Number(r.singer_user_id) === Number(params[0]) ||
              String(r.singer_key) === String(params[1])
          ),
        ];
      }

      if (q.startsWith('SELECT * FROM hiring_requests ORDER BY')) {
        return [[...requests]];
      }

      if (q.includes("SET status = 'Cancelled'")) {
        const [reason, auditLog, id, userId] = params;
        const row = requests.find(
          (r) => r.id === Number(id) && r.user_id === Number(userId)
        );
        if (row) {
          row.status = 'Cancelled';
          row.cancellation_reason = reason;
          row.audit_log = auditLog;
        }
        return [{ affectedRows: row ? 1 : 0 }];
      }

      if (q.includes('SET status = ?, rejection_reason = ?, singer_note = ?')) {
        const [status, rej, note, auditLog, id] = params;
        const row = requests.find((r) => r.id === Number(id));
        if (row) {
          row.status = status;
          row.rejection_reason = rej;
          row.singer_note = note;
          row.audit_log = auditLog;
        }
        return [{ affectedRows: row ? 1 : 0 }];
      }

      if (q.includes('SET status = ?, admin_reason = ?, audit_log = ?')) {
        const [status, reason, auditLog, id] = params;
        const row = requests.find((r) => r.id === Number(id));
        if (row) {
          row.status = status;
          row.admin_reason = reason;
          row.audit_log = auditLog;
        }
        return [{ affectedRows: row ? 1 : 0 }];
      }

      throw new Error(`Unhandled SQL in hiring mock pool: ${q}`);
    },
  };

  return { pool, users };
}

async function startServer() {
  const { pool, users } = createMockHiringPool();
  const app = createApp({ dbPoolGetter: () => pool });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
  const tokens = Object.fromEntries(
    users.map((u) => [u.id, signAuthToken(u).token])
  );
  return { server, baseUrl, tokens };
}

test('Hiring Requests API — Ownership, Role & Status Enforcement', async () => {
  const { server, baseUrl, tokens } = await startServer();
  const futureDate = '2027-06-15';

  try {
    // 1. Unauthenticated rejected with 401
    const unauth = await fetch(`${baseUrl}/hiring-requests/my`);
    assert.equal(unauth.status, 401);

    // 2. User 1 creates request (spoofed userId/status ignored -> forced Pending & userId=1)
    const createRes = await fetch(`${baseUrl}/hiring-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens[1]}`,
      },
      body: JSON.stringify({
        userId: 999,
        status: 'Completed',
        singerId: '4',
        eventType: 'Wedding',
        eventDate: futureDate,
        venueName: 'Grand Ballroom',
        city: 'Mumbai',
        contactDetails: 'User One • 9000000001',
      }),
    });
    assert.equal(createRes.status, 201);
    const createdJson = await createRes.json();
    assert.equal(createdJson.request.userId, 1);
    assert.equal(createdJson.request.status, 'Pending');
    assert.equal(createdJson.request.singerUserId, 4);
    const reqId = createdJson.request.id;

    // 3. User 1 lists own requests; User 2 sees empty list
    const u1List = await (
      await fetch(`${baseUrl}/hiring-requests/my`, {
        headers: { Authorization: `Bearer ${tokens[1]}` },
      })
    ).json();
    const u2List = await (
      await fetch(`${baseUrl}/hiring-requests/my`, {
        headers: { Authorization: `Bearer ${tokens[2]}` },
      })
    ).json();
    assert.equal(u1List.requests.length, 1);
    assert.equal(u2List.requests.length, 0);

    // 4. User 2 cannot read or cancel User 1's request (403)
    const u2Read = await fetch(`${baseUrl}/hiring-requests/${reqId}`, {
      headers: { Authorization: `Bearer ${tokens[2]}` },
    });
    assert.equal(u2Read.status, 403);

    const u2Cancel = await fetch(`${baseUrl}/hiring-requests/${reqId}/cancel`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens[2]}`,
      },
      body: JSON.stringify({ reason: 'Unauthorized attempt' }),
    });
    assert.equal(u2Cancel.status, 403);

    // 5. Pending Singer (id=3) blocked from enquiries (403)
    const pendingEnq = await fetch(`${baseUrl}/hiring-requests/enquiries`, {
      headers: { Authorization: `Bearer ${tokens[3]}` },
    });
    assert.equal(pendingEnq.status, 403);

    // 6. Other Approved Singer (id=5) cannot modify Singer 4's enquiry (403)
    const otherSingerAction = await fetch(
      `${baseUrl}/hiring-requests/${reqId}/singer-action`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens[5]}`,
        },
        body: JSON.stringify({ status: 'Accepted' }),
      }
    );
    assert.equal(otherSingerAction.status, 403);

    // 7. Approved Singer (id=4) sees enquiry and cannot set privileged status 'Completed' (400)
    const s4Enq = await (
      await fetch(`${baseUrl}/hiring-requests/enquiries`, {
        headers: { Authorization: `Bearer ${tokens[4]}` },
      })
    ).json();
    assert.equal(s4Enq.requests.length, 1);

    const badSingerStatus = await fetch(
      `${baseUrl}/hiring-requests/${reqId}/singer-action`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens[4]}`,
        },
        body: JSON.stringify({ status: 'Completed' }),
      }
    );
    assert.equal(badSingerStatus.status, 400);

    // 8. Approved Singer (id=4) accepts enquiry (200)
    const s4Accept = await fetch(
      `${baseUrl}/hiring-requests/${reqId}/singer-action`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens[4]}`,
        },
        body: JSON.stringify({ status: 'Accepted' }),
      }
    );
    assert.equal(s4Accept.status, 200);
    const acceptedJson = await s4Accept.json();
    assert.equal(acceptedJson.request.status, 'Accepted');

    // 9. Non-admin rejected from Admin endpoints (403)
    const userAdminAll = await fetch(`${baseUrl}/hiring-requests/admin/all`, {
      headers: { Authorization: `Bearer ${tokens[1]}` },
    });
    assert.equal(userAdminAll.status, 403);

    // 10. Admin lists & updates status (200), rejects invalid status (400), invalid ID (400), missing ID (404)
    const adminAll = await fetch(`${baseUrl}/hiring-requests/admin/all`, {
      headers: { Authorization: `Bearer ${tokens[6]}` },
    });
    assert.equal(adminAll.status, 200);

    const badId = await fetch(`${baseUrl}/hiring-requests/abc`, {
      headers: { Authorization: `Bearer ${tokens[6]}` },
    });
    assert.equal(badId.status, 400);

    const missingId = await fetch(`${baseUrl}/hiring-requests/99999`, {
      headers: { Authorization: `Bearer ${tokens[6]}` },
    });
    assert.equal(missingId.status, 404);

    const badAdminStatus = await fetch(
      `${baseUrl}/hiring-requests/admin/${reqId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens[6]}`,
        },
        body: JSON.stringify({ status: 'SuperApproved', reason: 'test' }),
      }
    );
    assert.equal(badAdminStatus.status, 400);

    const adminComplete = await fetch(
      `${baseUrl}/hiring-requests/admin/${reqId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens[6]}`,
        },
        body: JSON.stringify({
          status: 'Completed',
          reason: 'Event verified complete',
        }),
      }
    );
    assert.equal(adminComplete.status, 200);
    const completedJson = await adminComplete.json();
    assert.equal(completedJson.request.status, 'Completed');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
