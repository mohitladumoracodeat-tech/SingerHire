import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { signAuthToken } from '../src/utils/jwt.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_payment_suite';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

function createMockPaymentPool() {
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
      starting_price: null,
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
      starting_price: null,
    },
    {
      id: 4,
      name: 'Approved Singer',
      email: 'as@example.com',
      mobile: '9000000004',
      role: 'singer',
      city: 'Mumbai',
      account_status: 'Active',
      stage_name: 'Aarav Live',
      approval_status: 'Approved',
      starting_price: 25000,
    },
    {
      id: 5,
      name: 'Admin User',
      email: 'admin@example.com',
      mobile: '9000000005',
      role: 'admin',
      city: 'Mumbai',
      account_status: 'Active',
      stage_name: null,
      approval_status: null,
      starting_price: null,
    },
  ];

  const requests = [];
  const payments = [];
  let nextReqId = 1;
  let nextPayId = 1;

  const runner = {
    async query(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();

      if (normalized.startsWith('SELECT id FROM revoked_tokens')) {
        return [[]];
      }

      if (normalized.includes('FROM users u') && normalized.includes('WHERE u.id = ? AND u.role =')) {
        const u = users.find((x) => x.id === Number(params[0]) && x.role === 'singer');
        return [u ? [u] : []];
      }

      if (normalized.includes('FROM users u') && normalized.includes('WHERE u.id = ?')) {
        const u = users.find((x) => x.id === Number(params[0]));
        return [u ? [u] : []];
      }

      if (normalized.startsWith('SELECT id FROM users WHERE role = \'admin\'')) {
        const a = users.find((x) => x.role === 'admin');
        return [a ? [{ id: a.id }] : []];
      }

      if (normalized.startsWith('SELECT id FROM singer_availability')) {
        return [[]];
      }

      if (normalized.startsWith('SELECT id, reference FROM hiring_requests')) {
        return [[]];
      }

      if (normalized.startsWith('INSERT INTO notifications')) {
        return [{ insertId: 1 }];
      }

      if (normalized.startsWith('INSERT INTO hiring_requests')) {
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
          admin_reason: null,
          singer_note: null,
          audit_log: params[18],
          created_at: new Date(),
          updated_at: new Date(),
        };
        requests.push(row);
        return [{ insertId: row.id }];
      }

      if (normalized.startsWith('SELECT * FROM hiring_requests WHERE id = ?')) {
        const row = requests.find((r) => r.id === Number(params[0]));
        return [row ? [row] : []];
      }

      if (normalized.startsWith('INSERT INTO payments')) {
        const pay = {
          id: nextPayId++,
          booking_id: params[0],
          user_id: params[1],
          singer_user_id: params[2],
          amount: params[3],
          currency: 'INR',
          payment_method: params[4],
          payment_status: 'pending',
          payment_provider: params[5],
          transaction_reference: params[6],
          is_test: params[7],
          confirmed_by: null,
          audit_log: params[8],
          created_at: new Date(),
          paid_at: null,
          updated_at: new Date(),
        };
        payments.push(pay);
        return [{ insertId: pay.id }];
      }

      if (normalized.startsWith('SELECT * FROM payments WHERE booking_id IN')) {
        const idSet = new Set(params.map(Number));
        return [payments.filter((p) => idSet.has(Number(p.booking_id)))];
      }

      if (normalized.includes('FROM payments p') && normalized.includes('JOIN hiring_requests hr')) {
        let filtered = payments;
        if (normalized.includes('WHERE p.booking_id = ?')) {
          filtered = payments.filter((p) => p.booking_id === Number(params[0]));
        } else if (normalized.includes('WHERE p.id = ?')) {
          filtered = payments.filter((p) => p.id === Number(params[0]));
        }
        const joined = filtered.map((p) => {
          const hr = requests.find((r) => r.id === p.booking_id) || {};
          const u = users.find((x) => x.id === p.user_id) || {};
          const s = users.find((x) => x.id === p.singer_user_id) || {};
          return {
            ...p,
            booking_reference: hr.reference || '',
            booking_status: hr.status || '',
            singer_key: hr.singer_key || '',
            event_type: hr.event_type || '',
            event_date: hr.event_date || '',
            user_name: u.name || '',
            singer_name: hr.singer_name || s.stage_name || s.name || '',
          };
        });
        return [joined];
      }

      if (normalized.startsWith('SELECT * FROM payments WHERE booking_id = ?')) {
        const pay = payments.find((p) => p.booking_id === Number(params[0]));
        return [pay ? [pay] : []];
      }

      if (normalized.startsWith('UPDATE payments SET payment_status = \'paid\', payment_provider = \'demo\'')) {
        const payId = Number(params[params.length - 1]);
        const pay = payments.find((p) => p.id === payId);
        if (pay) {
          pay.payment_status = 'paid';
          pay.payment_provider = 'demo';
          pay.is_test = 1;
          pay.transaction_reference = params[0];
          pay.audit_log = params[1];
          pay.paid_at = new Date();
          pay.updated_at = new Date();
        }
        return [{ affectedRows: pay ? 1 : 0 }];
      }

      if (normalized.startsWith('UPDATE payments SET payment_status = \'paid\', payment_provider = \'offline\'')) {
        const payId = Number(params[params.length - 1]);
        const pay = payments.find((p) => p.id === payId);
        if (pay) {
          pay.payment_status = 'paid';
          pay.payment_provider = 'offline';
          pay.is_test = 0;
          pay.confirmed_by = params[0];
          pay.transaction_reference = params[1];
          pay.audit_log = params[2];
          pay.paid_at = new Date();
          pay.updated_at = new Date();
        }
        return [{ affectedRows: pay ? 1 : 0 }];
      }

      if (normalized.startsWith('SELECT * FROM payments WHERE id = ?')) {
        const pay = payments.find((p) => p.id === Number(params[0]));
        return [pay ? [pay] : []];
      }

      throw new Error(`Unhandled SQL in mock payment pool: ${normalized}`);
    },
    async getConnection() {
      return {
        query: runner.query,
        async beginTransaction() {},
        async commit() {},
        async rollback() {},
        release() {},
      };
    },
  };

  return runner;
}

function makeCookieHeader(userId, role) {
  const { token } = signAuthToken({ id: userId, role });
  return `singerhire_session=${token}`;
}

test('Payment Workflow — Offline, Online Demo QR, Production Lock & Revenue Exclusion', async () => {
  const pool = createMockPaymentPool();
  const app = createApp({ dbPoolGetter: () => pool });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const user1Cookie = makeCookieHeader(1, 'user');
  const user2Cookie = makeCookieHeader(2, 'user');
  const singerCookie = makeCookieHeader(4, 'singer');
  const adminCookie = makeCookieHeader(5, 'admin');

  const futureDate = '2099-12-20';

  try {
    // 1. User 1 creates offline hiring request with arbitrary amount=1 -> server ignores and uses DB starting_price (25000)
    const createOfflineRes = await fetch(`${baseUrl}/hiring-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'SingerHire',
        Cookie: user1Cookie,
      },
      body: JSON.stringify({
        singerId: '4',
        singerName: 'Aarav Live',
        singerCity: 'Mumbai',
        eventType: 'Wedding',
        eventDate: futureDate,
        venueName: 'Taj Palace',
        city: 'Mumbai',
        contactDetails: 'User One 9000000001',
        paymentMethod: 'offline',
        amount: 1, // Must be ignored
      }),
    });
    assert.equal(createOfflineRes.status, 201, await createOfflineRes.clone().text());
    const offlineData = await createOfflineRes.json();
    const offlineBooking = offlineData.request;
    assert.equal(offlineBooking.payment.paymentMethod, 'offline');
    assert.equal(offlineBooking.payment.paymentStatus, 'pending');
    assert.equal(offlineBooking.payment.amount, 25000);
    assert.equal(offlineBooking.payment.isTest, false);

    // 2. User 1 cannot confirm offline payment (403)
    const userConfirmBlocked = await fetch(
      `${baseUrl}/payments/${offlineBooking.id}/confirm-offline`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SingerHire',
          Cookie: user1Cookie,
        },
        body: JSON.stringify({ confirmed: true }),
      }
    );
    assert.equal(userConfirmBlocked.status, 403);

    // 3. User 1 cannot call simulate-demo on an offline booking (400)
    const demoOnOfflineBlocked = await fetch(
      `${baseUrl}/payments/${offlineBooking.id}/simulate-demo`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SingerHire',
          Cookie: user1Cookie,
        },
        body: JSON.stringify({}),
      }
    );
    assert.equal(demoOnOfflineBlocked.status, 400);

    // 4. Singer cannot confirm offline without { confirmed: true } (400)
    const confirmWithoutFlag = await fetch(
      `${baseUrl}/payments/${offlineBooking.id}/confirm-offline`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SingerHire',
          Cookie: singerCookie,
        },
        body: JSON.stringify({ confirmed: false }),
      }
    );
    assert.equal(confirmWithoutFlag.status, 400);

    // 5. Singer confirms offline payment -> status becomes paid (isTest=false)
    const singerConfirmRes = await fetch(
      `${baseUrl}/payments/${offlineBooking.id}/confirm-offline`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SingerHire',
          Cookie: singerCookie,
        },
        body: JSON.stringify({ confirmed: true }),
      }
    );
    assert.equal(singerConfirmRes.status, 200);
    const confirmedPay = (await singerConfirmRes.json()).payment;
    assert.equal(confirmedPay.paymentStatus, 'paid');
    assert.equal(confirmedPay.isTest, false);

    // 6. User 1 creates online_demo hiring request
    const createDemoRes = await fetch(`${baseUrl}/hiring-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'SingerHire',
        Cookie: user1Cookie,
      },
      body: JSON.stringify({
        singerId: '4',
        singerName: 'Aarav Live',
        singerCity: 'Mumbai',
        eventType: 'Corporate',
        eventDate: '2099-12-22',
        venueName: 'BKC Hall',
        city: 'Mumbai',
        contactDetails: 'User One 9000000001',
        paymentMethod: 'online_demo',
      }),
    });
    assert.equal(createDemoRes.status, 201);
    const demoBooking = (await createDemoRes.json()).request;
    assert.equal(demoBooking.payment.paymentMethod, 'online_demo');
    assert.equal(demoBooking.payment.paymentStatus, 'pending');
    assert.equal(demoBooking.payment.isTest, true);

    // 7. User 2 cannot simulate demo payment for User 1's booking (403)
    const wrongOwnerDemo = await fetch(
      `${baseUrl}/payments/${demoBooking.id}/simulate-demo`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SingerHire',
          Cookie: user2Cookie,
        },
        body: JSON.stringify({}),
      }
    );
    assert.equal(wrongOwnerDemo.status, 403);

    // 8. Production mode disables demo payment simulation unless ALLOW_DEMO_PAYMENTS=true
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAllowDemo = process.env.ALLOW_DEMO_PAYMENTS;
    process.env.NODE_ENV = 'production';
    delete process.env.ALLOW_DEMO_PAYMENTS;
    try {
      const prodBlocked = await fetch(
        `${baseUrl}/payments/${demoBooking.id}/simulate-demo`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'SingerHire',
            Cookie: user1Cookie,
          },
          body: JSON.stringify({}),
        }
      );
      assert.equal(prodBlocked.status, 403);
    } finally {
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;
      if (prevAllowDemo === undefined) delete process.env.ALLOW_DEMO_PAYMENTS;
      else process.env.ALLOW_DEMO_PAYMENTS = prevAllowDemo;
    }

    // 9. User 1 simulates demo payment -> status becomes paid (isTest=true, paymentProvider=demo_qr)
    const simulateRes = await fetch(
      `${baseUrl}/payments/${demoBooking.id}/simulate-demo`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SingerHire',
          Cookie: user1Cookie,
        },
        body: JSON.stringify({}),
      }
    );
    assert.equal(simulateRes.status, 200);
    const simulatedPay = (await simulateRes.json()).payment;
    assert.equal(simulatedPay.paymentStatus, 'paid');
    assert.equal(simulatedPay.isTest, true);
    assert.equal(simulatedPay.paymentProvider, 'demo');

    // 10. Duplicate demo payment simulation is blocked (409)
    const duplicateDemo = await fetch(
      `${baseUrl}/payments/${demoBooking.id}/simulate-demo`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SingerHire',
          Cookie: user1Cookie,
        },
        body: JSON.stringify({}),
      }
    );
    assert.equal(duplicateDemo.status, 409);

    // 11. Admin payment summary excludes demo payments from confirmedOfflineRevenue
    const adminPayRes = await fetch(`${baseUrl}/payments/admin`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(adminPayRes.status, 200);
    const adminPayData = await adminPayRes.json();
    assert.equal(adminPayData.summary.totalPayments, 2);
    assert.equal(adminPayData.summary.confirmedOfflineRevenue, 25000);
    assert.equal(adminPayData.summary.demoPaidCount, 1);
    assert.equal(adminPayData.summary.demoPaidAmount, 25000);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
});
