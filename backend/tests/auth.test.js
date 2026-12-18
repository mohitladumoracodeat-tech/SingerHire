import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
process.env.JWT_EXPIRES_IN = '7d';
process.env.BCRYPT_ROUNDS = '4';
process.env.CORS_ORIGIN = 'http://localhost:5173';

const { createApp } = await import('../src/app.js');
const { createAuthMiddleware } = await import('../src/middleware/auth.js');

function createMockDb() {
  const state = {
    users: [],
    singerProfiles: [],
    revokedTokens: [],
    nextUserId: 1,
    nextProfileId: 1,
    disconnected: false,
  };

  async function query(sql, params = []) {
    if (state.disconnected) {
      throw new Error('DB connection lost');
    }

    if (sql.includes('SELECT 1 AS ok')) {
      return [[{ ok: 1 }]];
    }

    if (sql.includes('FROM users WHERE email = ? OR mobile = ?')) {
      const [email, mobile] = params;
      const found = state.users.filter(
        (u) => u.email === email || u.mobile === mobile
      );
      return [found];
    }

    if (sql.startsWith('INSERT INTO users')) {
      const [name, email, mobile, passwordHash, city] = params;
      const role = sql.includes("'singer'") ? 'singer' : 'user';
      const id = state.nextUserId++;
      state.users.push({
        id,
        name,
        email,
        mobile,
        password_hash: passwordHash,
        role,
        city,
        account_status: 'Active',
      });
      return [{ insertId: id }];
    }

    if (sql.startsWith('INSERT INTO singer_profiles')) {
      const [
        userId,
        stageName,
        primaryGenre,
        additionalGenres,
        languages,
        performanceType,
        experienceYears,
        bio,
        location,
        socialLink,
        eventTypes,
        startingPrice,
        pricingUnit,
        serviceDescription,
      ] = params;
      const id = state.nextProfileId++;
      state.singerProfiles.push({
        id,
        user_id: userId,
        stage_name: stageName,
        primary_genre: primaryGenre,
        additional_genres: additionalGenres,
        languages,
        performance_type: performanceType,
        experience_years: experienceYears,
        bio,
        location,
        social_link: socialLink,
        event_types: eventTypes,
        starting_price: startingPrice,
        pricing_unit: pricingUnit,
        service_description: serviceDescription,
        approval_status: 'Pending Review',
      });
      return [{ insertId: id }];
    }

    if (sql.includes('WHERE u.email = ? OR u.mobile = ?')) {
      const [id1, id2] = params;
      const user = state.users.find((u) => u.email === id1 || u.mobile === id2);
      if (!user) return [[]];
      const sp = state.singerProfiles.find((p) => p.user_id === user.id);
      return [
        [
          {
            ...user,
            stage_name: sp?.stage_name || null,
            approval_status: sp?.approval_status || null,
          },
        ],
      ];
    }

    if (sql.includes('WHERE u.id = ?')) {
      const [userId] = params;
      const user = state.users.find((u) => u.id === userId);
      if (!user) return [[]];
      const sp = state.singerProfiles.find((p) => p.user_id === user.id);
      return [
        [
          {
            ...user,
            stage_name: sp?.stage_name || null,
            approval_status: sp?.approval_status || null,
          },
        ],
      ];
    }

    if (sql.includes('FROM revoked_tokens WHERE jti = ?')) {
      const [jti] = params;
      return [state.revokedTokens.filter((t) => t.jti === jti)];
    }

    if (sql.startsWith('INSERT IGNORE INTO revoked_tokens')) {
      const [jti, expiresAt] = params;
      if (!state.revokedTokens.some((t) => t.jti === jti)) {
        state.revokedTokens.push({ id: state.revokedTokens.length + 1, jti, expires_at: expiresAt });
      }
      return [{ affectedRows: 1 }];
    }

    if (sql.startsWith('UPDATE users SET failed_login_attempts')) {
      return [{ affectedRows: 1 }];
    }

    if (sql.startsWith('DELETE FROM revoked_tokens')) {
      return [{ affectedRows: 0 }];
    }

    throw new Error(`Unhandled mock SQL: ${sql}`);
  }

  async function getConnection() {
    return {
      query,
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
    };
  }

  return {
    state,
    pool: { query, getConnection },
  };
}

describe('SingerHire Backend Auth API (Mocked MySQL)', () => {
  const mockDb = createMockDb();
  let server;
  let baseUrl;
  let userToken;
  let singerToken;
  let adminToken;

  before(async () => {
    const adminHash = await bcrypt.hash('AdminPass123!', 4);
    mockDb.state.users.push({
      id: mockDb.state.nextUserId++,
      name: 'Platform Admin',
      email: 'admin.test@example.com',
      mobile: '9999999999',
      password_hash: adminHash,
      role: 'admin',
      city: 'Mumbai',
      account_status: 'Active',
    });

    const suspendedHash = await bcrypt.hash('UserPass123!', 4);
    mockDb.state.users.push({
      id: mockDb.state.nextUserId++,
      name: 'Suspended User',
      email: 'suspended.test@example.com',
      mobile: '8888888888',
      password_hash: suspendedHash,
      role: 'user',
      city: 'Delhi',
      account_status: 'Suspended',
    });

    const { authenticateJwt, authorizeRoles } = createAuthMiddleware(() => mockDb.pool);
    const app = createApp({
      dbPoolGetter: () => mockDb.pool,
      registerRoutes: (instance) => {
        instance.get(
          '/api/v1/test-admin-only',
          authenticateJwt,
          authorizeRoles('admin'),
          (_req, res) => {
            res.json({ ok: true });
          }
        );
      },
    });

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('17. Health endpoint reports connected when DB is reachable', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.database, 'connected');
  });

  it('1 & 5. User registration hashes password and forces role=user', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register/user`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: 'user.test@example.com',
        mobile: '9123456780',
        password: 'UserPass123!',
        city: 'Mumbai',
        role: 'admin',
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.ok, true);
    assert.equal(body.user.role, 'user');
    assert.equal(body.user.password_hash, undefined);
    assert.ok(body.token);
    userToken = body.token;

    const stored = mockDb.state.users.find((u) => u.email === 'user.test@example.com');
    assert.notEqual(stored.password_hash, 'UserPass123!');
    assert.equal(await bcrypt.compare('UserPass123!', stored.password_hash), true);
  });

  it('3. Duplicate email is rejected with 409', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register/user`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dup Email',
        email: 'USER.TEST@example.com',
        mobile: '9123456789',
        password: 'UserPass123!',
        city: 'Pune',
      }),
    });
    assert.equal(res.status, 409);
  });

  it('4. Duplicate mobile is rejected with 409', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register/user`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dup Mobile',
        email: 'unique.test@example.com',
        mobile: '9123456780',
        password: 'UserPass123!',
        city: 'Pune',
      }),
    });
    assert.equal(res.status, 409);
  });

  it('2. Singer registration creates user + Pending Review profile', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register/singer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Singer',
        stageName: 'Singer Live',
        email: 'singer.test@example.com',
        mobile: '9223456780',
        password: 'SingerPass123!',
        city: 'Delhi',
        primaryGenre: 'Sufi',
        languages: ['Hindi', 'Urdu'],
        approval_status: 'Approved',
        role: 'admin',
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.user.role, 'singer');
    assert.equal(body.user.status, 'Pending Review');
    assert.equal(body.user.password_hash, undefined);
    singerToken = body.token;
  });

  it('6. User login sets HttpOnly cookie and omits token from JSON body', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'user.test@example.com',
        password: 'UserPass123!',
      }),
    });
    const body = await res.json();
    const setCookie = res.headers.get('set-cookie') || '';
    assert.equal(res.status, 200);
    assert.equal(body.user.role, 'user');
    assert.equal(body.user.password_hash, undefined);
    assert.equal(body.token, undefined);
    assert.match(setCookie, /singerhire_session=/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);
    userToken = setCookie.split(';')[0];
  });

  it('7 & 10. Pending/Rejected Singer login is blocked (403, no cookie); Approved Singer login succeeds', async () => {
    // 1) Pending Review -> 403 SINGER_PENDING_APPROVAL, no cookie
    const pendingRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: '9223456780',
        password: 'SingerPass123!',
      }),
    });
    const pendingBody = await pendingRes.json();
    assert.equal(pendingRes.status, 403);
    assert.equal(pendingBody.code, 'SINGER_PENDING_APPROVAL');
    assert.equal(pendingRes.headers.get('set-cookie'), null);

    // 2) Rejected -> 403 SINGER_REJECTED, no cookie
    const singerProfile = mockDb.state.singerProfiles.find(
      (p) => p.stage_name === 'Singer Live'
    );
    singerProfile.approval_status = 'Rejected';
    const rejectedRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: '9223456780',
        password: 'SingerPass123!',
      }),
    });
    const rejectedBody = await rejectedRes.json();
    assert.equal(rejectedRes.status, 403);
    assert.equal(rejectedBody.code, 'SINGER_REJECTED');
    assert.equal(rejectedRes.headers.get('set-cookie'), null);

    // 3) Approved -> 200 + HttpOnly cookie
    singerProfile.approval_status = 'Approved';
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: '9223456780',
        password: 'SingerPass123!',
      }),
    });
    const body = await res.json();
    const setCookie = res.headers.get('set-cookie') || '';
    assert.equal(res.status, 200);
    assert.equal(body.user.role, 'singer');
    assert.equal(body.user.status, 'Approved');
    assert.equal(body.token, undefined);
    assert.match(setCookie, /singerhire_session=/);
    singerToken = setCookie.split(';')[0];
  });

  it('8. Admin login succeeds with provisioned admin account and sets HttpOnly cookie', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'admin.test@example.com',
        password: 'AdminPass123!',
      }),
    });
    const body = await res.json();
    const setCookie = res.headers.get('set-cookie') || '';
    assert.equal(res.status, 200);
    assert.equal(body.user.role, 'admin');
    assert.equal(body.token, undefined);
    assert.match(setCookie, /singerhire_session=/);
    adminToken = setCookie.split(';')[0];
  });

  it('9. Invalid credentials are rejected with 401', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'user.test@example.com',
        password: 'WrongPassword!',
      }),
    });
    assert.equal(res.status, 401);
  });

  it('11. Suspended account login is rejected with 403', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'suspended.test@example.com',
        password: 'UserPass123!',
      }),
    });
    assert.equal(res.status, 403);
  });

  it('12. Invalid JWT is rejected with 401', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    });
    assert.equal(res.status, 401);
  });

  it('13. Expired JWT is rejected with 401', async () => {
    const expired = jwt.sign(
      { sub: '1', role: 'admin' },
      process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: '-10s', jwtid: 'expired-jti' }
    );
    const res = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${expired}` },
    });
    assert.equal(res.status, 401);
  });

  it('15. Role authorization rejects user on admin route and allows admin via HttpOnly cookie', async () => {
    const userRes = await fetch(`${baseUrl}/api/v1/test-admin-only`, {
      headers: { Cookie: userToken },
    });
    assert.equal(userRes.status, 403);

    const adminRes = await fetch(`${baseUrl}/api/v1/test-admin-only`, {
      headers: { Cookie: adminToken },
    });
    assert.equal(adminRes.status, 200);
  });

  it('14. CSRF blocks state-changing cookie requests without X-Requested-With; Logout revokes session & clears cookie', async () => {
    const csrfBlockedRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Cookie: singerToken },
    });
    assert.equal(csrfBlockedRes.status, 403);

    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: {
        Cookie: singerToken,
        'X-Requested-With': 'SingerHire',
      },
    });
    assert.equal(logoutRes.status, 200);

    const meRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Cookie: singerToken },
    });
    assert.equal(meRes.status, 401);
  });

  it('16. Database disconnect is handled safely on health endpoint (503)', async () => {
    mockDb.state.disconnected = true;
    const res = await fetch(`${baseUrl}/api/v1/health`);
    const body = await res.json();
    assert.equal(res.status, 503);
    assert.equal(body.ok, false);
    assert.equal(body.database, 'disconnected');
    mockDb.state.disconnected = false;
  });
});
