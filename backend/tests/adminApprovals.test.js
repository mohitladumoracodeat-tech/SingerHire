import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { signAuthToken } from '../src/utils/jwt.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_admin_approvals';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

function createMockApprovalPool() {
  const users = [
    {
      id: 1,
      name: 'Normal User',
      email: 'u@example.com',
      mobile: '9000000011',
      role: 'user',
      city: 'Mumbai',
      account_status: 'Active',
      created_at: new Date(),
    },
    {
      id: 2,
      name: 'Singer Applicant',
      email: 's@example.com',
      mobile: '9000000012',
      role: 'singer',
      city: 'Pune',
      account_status: 'Active',
      created_at: new Date(),
    },
    {
      id: 3,
      name: 'Platform Admin',
      email: 'a@example.com',
      mobile: '9000000013',
      role: 'admin',
      city: 'Delhi',
      account_status: 'Active',
      created_at: new Date(),
    },
  ];

  const profiles = [
    {
      id: 10,
      user_id: 2,
      stage_name: 'Applicant Stage',
      primary_genre: 'Bollywood',
      additional_genres: JSON.stringify(['Sufi']),
      languages: JSON.stringify(['Hindi', 'English']),
      performance_type: 'Solo',
      experience_years: 4,
      bio: 'Live stage singer',
      location: 'Maharashtra',
      social_link: 'https://youtube.com/demo',
      event_types: JSON.stringify(['Wedding']),
      starting_price: 25000,
      pricing_unit: 'Per Event',
      service_description: 'Full acoustic set',
      approval_status: 'Pending Review',
      review_reason: null,
      reviewed_by: null,
      reviewed_at: null,
    },
  ];

  const pool = {
    async query(sql, params = []) {
      const q = sql.replace(/\s+/g, ' ').trim();

      if (q.startsWith('SELECT id FROM revoked_tokens')) {
        return [[]];
      }

      if (q.includes('FROM users u LEFT JOIN singer_profiles sp') && q.includes('WHERE u.id = ?')) {
        const u = users.find((x) => x.id === Number(params[0]));
        if (!u) return [[]];
        const sp = profiles.find((p) => p.user_id === u.id);
        return [[{
          ...u,
          stage_name: sp?.stage_name || null,
          approval_status: sp?.approval_status || null,
          review_reason: sp?.review_reason || null,
          reviewed_at: sp?.reviewed_at || null,
        }]];
      }

      if (q.includes("WHERE u.role = 'singer' ORDER BY")) {
        return [profiles.map((sp) => {
          const u = users.find((x) => x.id === sp.user_id);
          const rev = users.find((x) => x.id === sp.reviewed_by);
          return {
            user_id: u.id,
            full_name: u.name,
            email: u.email,
            mobile: u.mobile,
            city: u.city,
            account_status: u.account_status,
            created_at: u.created_at,
            profile_id: sp.id,
            stage_name: sp.stage_name,
            primary_genre: sp.primary_genre,
            additional_genres: sp.additional_genres,
            languages: sp.languages,
            performance_type: sp.performance_type,
            experience_years: sp.experience_years,
            bio: sp.bio,
            location: sp.location,
            social_link: sp.social_link,
            event_types: sp.event_types,
            starting_price: sp.starting_price,
            pricing_unit: sp.pricing_unit,
            service_description: sp.service_description,
            approval_status: sp.approval_status,
            review_reason: sp.review_reason,
            reviewed_by: sp.reviewed_by,
            reviewed_at: sp.reviewed_at,
            reviewed_by_name: rev?.name || null,
          };
        })];
      }

      if (q.includes('FROM singer_profiles sp INNER JOIN users u ON u.id = sp.user_id WHERE sp.user_id = ?')) {
        const sp = profiles.find((p) => p.user_id === Number(params[0]));
        return [sp ? [{ id: sp.id, user_id: sp.user_id }] : []];
      }

      if (q.startsWith('UPDATE singer_profiles SET approval_status = ?')) {
        const [status, reason, adminId, singerUserId] = params;
        const sp = profiles.find((p) => p.user_id === Number(singerUserId));
        if (sp) {
          sp.approval_status = status;
          sp.review_reason = reason;
          sp.reviewed_by = adminId;
          sp.reviewed_at = new Date();
        }
        return [{ affectedRows: sp ? 1 : 0 }];
      }

      if (q.includes('INNER JOIN singer_profiles sp ON sp.user_id = u.id LEFT JOIN users reviewer') && q.includes('WHERE u.id = ?')) {
        const sp = profiles.find((p) => p.user_id === Number(params[0]));
        const u = users.find((x) => x.id === sp?.user_id);
        const rev = users.find((x) => x.id === sp?.reviewed_by);
        return [[{
          user_id: u.id,
          full_name: u.name,
          email: u.email,
          mobile: u.mobile,
          city: u.city,
          account_status: u.account_status,
          created_at: u.created_at,
          profile_id: sp.id,
          stage_name: sp.stage_name,
          primary_genre: sp.primary_genre,
          additional_genres: sp.additional_genres,
          languages: sp.languages,
          performance_type: sp.performance_type,
          experience_years: sp.experience_years,
          bio: sp.bio,
          location: sp.location,
          social_link: sp.social_link,
          event_types: sp.event_types,
          starting_price: sp.starting_price,
          pricing_unit: sp.pricing_unit,
          service_description: sp.service_description,
          approval_status: sp.approval_status,
          review_reason: sp.review_reason,
          reviewed_by: sp.reviewed_by,
          reviewed_at: sp.reviewed_at,
          reviewed_by_name: rev?.name || null,
        }]];
      }

      throw new Error(`Unhandled SQL in adminApprovals test: ${q}`);
    },
  };

  return { pool, users };
}

test('Admin Singer Approvals — Role, Reason & Audit Metadata', async () => {
  const { pool, users } = createMockApprovalPool();
  const app = createApp({ dbPoolGetter: () => pool });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
  const tokens = Object.fromEntries(users.map((u) => [u.id, signAuthToken(u).token]));

  try {
    // 1. Non-admin (User & Singer) rejected with 403
    const userList = await fetch(`${baseUrl}/admin/singers`, {
      headers: { Authorization: `Bearer ${tokens[1]}` },
    });
    assert.equal(userList.status, 403);

    const selfApprove = await fetch(`${baseUrl}/admin/singers/2/approval`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens[2]}`,
      },
      body: JSON.stringify({ status: 'Approved' }),
    });
    assert.equal(selfApprove.status, 403);

    // 2. Admin lists pending singers
    const adminListRes = await fetch(`${baseUrl}/admin/singers`, {
      headers: { Authorization: `Bearer ${tokens[3]}` },
    });
    assert.equal(adminListRes.status, 200);
    const adminListJson = await adminListRes.json();
    assert.equal(adminListJson.singers.length, 1);
    assert.equal(adminListJson.singers[0].status, 'Pending Review');

    // 3. Reject without reason -> 400
    const rejectNoReason = await fetch(`${baseUrl}/admin/singers/2/approval`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens[3]}`,
      },
      body: JSON.stringify({ status: 'Rejected', reason: '' }),
    });
    assert.equal(rejectNoReason.status, 400);

    // 4. Reject with reason -> 200, records reviewer & timestamp
    const rejectOk = await fetch(`${baseUrl}/admin/singers/2/approval`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens[3]}`,
      },
      body: JSON.stringify({ status: 'Rejected', reason: 'Add live audio clip' }),
    });
    assert.equal(rejectOk.status, 200);
    const rejectedJson = await rejectOk.json();
    assert.equal(rejectedJson.singer.status, 'Rejected');
    assert.equal(rejectedJson.singer.reviewReason, 'Add live audio clip');
    assert.equal(rejectedJson.singer.reviewedByName, 'Platform Admin');
    assert.ok(rejectedJson.singer.reviewedAt);

    // 5. Approve -> 200
    const approveOk = await fetch(`${baseUrl}/admin/singers/2/approval`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens[3]}`,
      },
      body: JSON.stringify({ status: 'Approved' }),
    });
    assert.equal(approveOk.status, 200);
    const approvedJson = await approveOk.json();
    assert.equal(approvedJson.singer.status, 'Approved');
    assert.equal(approvedJson.singer.verified, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
