import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcrypt';
import { createAuthService } from '../src/services/authService.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_phase22_suite_32ch';
process.env.BCRYPT_ROUNDS = '4';

function createPhase22MockPool() {
  const users = [];
  const otps = [];
  let nextUserId = 1;
  let nextOtpId = 1;

  const pool = {
    users,
    otps,
    async addUser({ name, email, mobile, password, role = 'user', approvalStatus = 'Approved' }) {
      const hash = await bcrypt.hash(password, 4);
      const u = {
        id: nextUserId++,
        name,
        email,
        mobile,
        password_hash: hash,
        role,
        city: 'Mumbai',
        account_status: 'Active',
        failed_login_attempts: 0,
        locked_until: null,
        password_changed_at: null,
        stage_name: role === 'singer' ? `${name} Stage` : null,
        approval_status: role === 'singer' ? approvalStatus : null,
        review_reason: null,
        reviewed_at: null,
      };
      users.push(u);
      return u;
    },
    async query(sql, params = []) {
      const q = sql.replace(/\s+/g, ' ').trim();

      if (q.includes('FROM users u') && q.includes('WHERE u.email = ? OR u.mobile = ?')) {
        const [email, mobile] = params;
        const found = users.filter((u) => u.email === email || u.mobile === mobile);
        return [found.map((u) => ({ ...u }))];
      }

      if (q.startsWith('UPDATE users SET failed_login_attempts = ?, locked_until = NULL WHERE id = ?')) {
        const [attempts, id] = params;
        const u = users.find((x) => x.id === Number(id));
        if (u) {
          u.failed_login_attempts = attempts;
          u.locked_until = null;
        }
        return [{ affectedRows: u ? 1 : 0 }];
      }

      if (q.startsWith('UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?')) {
        const [attempts, lockedUntil, id] = params;
        const u = users.find((x) => x.id === Number(id));
        if (u) {
          u.failed_login_attempts = attempts;
          u.locked_until = lockedUntil;
        }
        return [{ affectedRows: u ? 1 : 0 }];
      }

      if (q.startsWith('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?')) {
        const u = users.find((x) => x.id === Number(params[0]));
        if (u) {
          u.failed_login_attempts = 0;
          u.locked_until = null;
        }
        return [{ affectedRows: u ? 1 : 0 }];
      }

      if (q.startsWith('SELECT locked_until FROM users WHERE id = ?')) {
        const u = users.find((x) => x.id === Number(params[0]));
        return [u ? [{ locked_until: u.locked_until }] : []];
      }

      if (q.startsWith('SELECT id, account_status FROM users WHERE email = ?')) {
        const u = users.find((x) => x.email === params[0]);
        return [u ? [{ id: u.id, account_status: u.account_status }] : []];
      }

      if (q.includes('FROM password_reset_otps') && q.includes('INTERVAL 60 SECOND')) {
        const uid = Number(params[0]);
        const recent = otps.filter(
          (o) => o.user_id === uid && o.used_at === null && Date.now() - o.created_at.getTime() < 60000
        );
        return [recent];
      }

      if (q.startsWith('INSERT INTO password_reset_otps')) {
        const [userId, email, otpHash, expiresAt] = params;
        const row = {
          id: nextOtpId++,
          user_id: userId,
          email,
          otp_hash: otpHash,
          reset_token_hash: null,
          attempts: 0,
          expires_at: expiresAt,
          used_at: null,
          created_at: new Date(),
        };
        otps.push(row);
        return [{ insertId: row.id }];
      }

      if (q.includes('SELECT id, user_id, otp_hash, attempts, expires_at, used_at FROM password_reset_otps')) {
        const email = params[0];
        const matching = otps.filter((o) => o.email === email && o.used_at === null).sort((a, b) => b.id - a.id);
        return [matching.slice(0, 1).map((o) => ({ ...o }))];
      }

      if (q.startsWith("UPDATE password_reset_otps SET used_at = NOW(), otp_hash = '' WHERE user_id = ? AND id <> ? AND used_at IS NULL")) {
        const [uid, keepId] = params;
        otps.forEach((o) => {
          if (o.user_id === Number(uid) && o.id !== Number(keepId) && o.used_at === null) {
            o.used_at = new Date();
            o.otp_hash = '';
          }
        });
        return [{ affectedRows: 1 }];
      }

      if (q.startsWith("UPDATE password_reset_otps SET used_at = NOW(), otp_hash = '' WHERE id = ?")) {
        const o = otps.find((x) => x.id === Number(params[0]));
        if (o) {
          o.used_at = new Date();
          o.otp_hash = '';
        }
        return [{ affectedRows: o ? 1 : 0 }];
      }

      if (q.startsWith("UPDATE password_reset_otps SET attempts = ?, used_at = NOW(), otp_hash = '' WHERE id = ?")) {
        const [attempts, id] = params;
        const o = otps.find((x) => x.id === Number(id));
        if (o) {
          o.attempts = attempts;
          o.used_at = new Date();
          o.otp_hash = '';
        }
        return [{ affectedRows: o ? 1 : 0 }];
      }

      if (q.startsWith('UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id = ?')) {
        const o = otps.find((x) => x.id === Number(params[0]));
        if (o) o.attempts += 1;
        return [{ affectedRows: o ? 1 : 0 }];
      }

      if (q.startsWith('UPDATE password_reset_otps SET reset_token_hash = ?')) {
        const [hash, id] = params;
        const o = otps.find((x) => x.id === Number(id));
        if (o) {
          o.reset_token_hash = hash;
          o.otp_hash = '';
        }
        return [{ affectedRows: o ? 1 : 0 }];
      }

      return [[]];
    },
  };
  return pool;
}

test('Phase 22 OTP: 5-min expiry, 5-attempt invalidation, reuse prevention, fresh new OTP', async () => {
  const pool = createPhase22MockPool();
  const user = await pool.addUser({ name: 'OTP Tester', email: 'otp@test.in', mobile: '9000000001', password: 'Pass@123' });

  let sentOtp = '';
  const service = createAuthService(() => pool, {
    sendMail: async ({ otp }) => {
      sentOtp = otp;
    },
  });

  await service.requestOtp({ email: user.email });
  const firstOtp = sentOtp;
  const otpRow = pool.otps[pool.otps.length - 1];
  const ttlMs = new Date(otpRow.expires_at).getTime() - Date.now();
  assert.ok(ttlMs > 4 * 60 * 1000 && ttlMs <= 5 * 60 * 1000 + 1000, 'OTP TTL must be 5 minutes');

  // Immediate second request -> 429 OTP_COOLDOWN with remainingSeconds
  await assert.rejects(
    () => service.requestOtp({ email: user.email }),
    (err) => err.statusCode === 429 && err.details.code === 'OTP_COOLDOWN' && err.details.remainingSeconds >= 1 && err.details.remainingSeconds <= 60
  );

  // Resend after 60s succeeds and invalidates firstOtp
  otpRow.created_at = new Date(Date.now() - 61000);
  await service.requestOtp({ email: user.email });
  const secondOtp = sentOtp;
  assert.ok(otpRow.used_at !== null, 'Previous OTP must be invalidated after successful resend');
  assert.ok(secondOtp && secondOtp.length === 6);
  const latestOtpRow = pool.otps[pool.otps.length - 1];

  // 4 incorrect attempts -> 400 with remainingAttempts 4,3,2,1
  for (let i = 1; i <= 4; i += 1) {
    await assert.rejects(
      () => service.verifyOtp({ email: user.email, otp: '000000' }),
      (err) => err.statusCode === 400 && err.details.remainingAttempts === 5 - i
    );
  }

  // 5th incorrect attempt -> 429 & invalidates OTP
  await assert.rejects(
    () => service.verifyOtp({ email: user.email, otp: '000000' }),
    (err) => err.statusCode === 429 && err.details.code === 'OTP_INVALIDATED'
  );
  assert.ok(otpRow.used_at !== null);

  // 6th attempt even with real OTP -> rejected
  await assert.rejects(() => service.verifyOtp({ email: user.email, otp: sentOtp }), { statusCode: 400 });

  // Bypass cooldown in mock to request a fresh OTP -> fresh counter & valid within 5 mins
  latestOtpRow.created_at = new Date(Date.now() - 65000);
  await service.requestOtp({ email: user.email });
  const verified = await service.verifyOtp({ email: user.email, otp: sentOtp });
  assert.ok(verified.resetToken);

  // Reused OTP rejected
  await assert.rejects(() => service.verifyOtp({ email: user.email, otp: sentOtp }), { statusCode: 400 });

  // Expired OTP rejected
  const thirdOtpRow = pool.otps[pool.otps.length - 1];
  thirdOtpRow.created_at = new Date(Date.now() - 65000);
  pool.otps.forEach((o) => { o.used_at = new Date(); });
  await service.requestOtp({ email: user.email });
  const latest = pool.otps[pool.otps.length - 1];
  latest.expires_at = new Date(Date.now() - 1000);
  await assert.rejects(
    () => service.verifyOtp({ email: user.email, otp: sentOtp }),
    (err) => err.statusCode === 400 && err.details.code === 'OTP_EXPIRED'
  );
});

test('Phase 22 Login Lockout: 4 failures -> 5h lock (423), no extend during lock, expiry unlock, User/Singer/Admin', async () => {
  const pool = createPhase22MockPool();
  const u = await pool.addUser({ name: 'U', email: 'u@test.in', mobile: '9100000001', password: 'Pass@123', role: 'user' });
  const s = await pool.addUser({ name: 'S', email: 's@test.in', mobile: '9100000002', password: 'Pass@123', role: 'singer', approvalStatus: 'Pending Review' });
  const a = await pool.addUser({ name: 'A', email: 'a@test.in', mobile: '9100000003', password: 'Pass@123', role: 'admin' });
  const service = createAuthService(() => pool);

  // Unknown identifier -> 401, does not create or lock
  await assert.rejects(() => service.login({ identifier: 'nobody@test.in', password: 'x' }), { statusCode: 401 });
  assert.equal(pool.users.length, 3);

  // 3 failures do not lock; 1 success resets counter
  for (let i = 0; i < 3; i += 1) {
    await assert.rejects(() => service.login({ identifier: u.email, password: 'wrong' }), { statusCode: 401 });
  }
  assert.equal(u.failed_login_attempts, 3);
  const okRes = await service.login({ identifier: u.email, password: 'Pass@123' });
  assert.equal(okRes.user.role, 'user');
  assert.equal(u.failed_login_attempts, 0);

  // 4 consecutive failures -> 423 ACCOUNT_LOCKED (~5 hours)
  for (let i = 0; i < 3; i += 1) {
    await assert.rejects(() => service.login({ identifier: u.email, password: 'wrong' }), { statusCode: 401 });
  }
  let lockedUntilFirst = '';
  await assert.rejects(
    () => service.login({ identifier: u.email, password: 'wrong' }),
    (err) => {
      lockedUntilFirst = err.details.lockedUntil;
      return (
        err.statusCode === 423 &&
        err.details.code === 'ACCOUNT_LOCKED' &&
        err.details.remainingSeconds >= 17990 &&
        err.details.remainingSeconds <= 18000
      );
    }
  );

  // Correct password during lock is rejected (423) and does NOT extend lock
  await assert.rejects(
    () => service.login({ identifier: u.email, password: 'Pass@123' }),
    (err) => err.statusCode === 423 && err.details.lockedUntil === lockedUntilFirst
  );

  // Incorrect password during lock does NOT extend lock
  await assert.rejects(
    () => service.login({ identifier: u.email, password: 'wrong' }),
    (err) => err.statusCode === 423 && err.details.lockedUntil === lockedUntilFirst
  );

  // After lock expiry -> login succeeds & resets counter
  u.locked_until = new Date(Date.now() - 1000);
  const afterExpiry = await service.login({ identifier: u.email, password: 'Pass@123' });
  assert.equal(afterExpiry.user.email, u.email);
  assert.equal(u.failed_login_attempts, 0);
  assert.equal(u.locked_until, null);

  // Pending Singer & Admin follow same lockout rule
  for (let i = 0; i < 3; i += 1) {
    await assert.rejects(() => service.login({ identifier: s.email, password: 'wrong' }), { statusCode: 401 });
    await assert.rejects(() => service.login({ identifier: a.email, password: 'wrong' }), { statusCode: 401 });
  }
  await assert.rejects(() => service.login({ identifier: s.email, password: 'wrong' }), { statusCode: 423 });
  await assert.rejects(() => service.login({ identifier: a.email, password: 'wrong' }), { statusCode: 423 });
});
