import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthController } from '../src/controllers/authController.js';
import { createAuthService } from '../src/services/authService.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_otp_suite';
process.env.BCRYPT_ROUNDS = '4';

function createOtpMockPool() {
  const users = [
    {
      id: 1,
      name: 'OTP User',
      email: 'otpuser@example.com',
      mobile: '9000000099',
      password_hash: 'old_hash',
      role: 'user',
      city: 'Mumbai',
      account_status: 'Active',
    },
  ];
  const otps = [];
  let nextOtpId = 1;

  const pool = {
    async query(sql, params = []) {
      const q = sql.replace(/\s+/g, ' ').trim();

      if (q.startsWith('SELECT id, account_status FROM users WHERE email = ?')) {
        const u = users.find((x) => x.email === params[0]);
        return [u ? [{ id: u.id, account_status: u.account_status }] : []];
      }

      if (q.includes('FROM password_reset_otps') && q.includes('INTERVAL 60 SECOND')) {
        const uid = Number(params[0]);
        const recent = otps.filter(
          (o) =>
            o.user_id === uid &&
            o.used_at === null &&
            Date.now() - o.created_at.getTime() < 60000
        );
        return [recent];
      }

      if (q.startsWith('INSERT INTO password_reset_otps')) {
        const [userId, email, otpHash, expiresAt] = params;
        otps.push({
          id: nextOtpId++,
          user_id: userId,
          email,
          otp_hash: otpHash,
          reset_token_hash: null,
          attempts: 0,
          expires_at: expiresAt,
          used_at: null,
          created_at: new Date(),
        });
        return [{ insertId: nextOtpId - 1 }];
      }

      if (q.includes('SELECT id, user_id, otp_hash, attempts, expires_at, used_at FROM password_reset_otps')) {
        const email = params[0];
        const matching = otps
          .filter((o) => o.email === email && o.used_at === null)
          .sort((a, b) => b.id - a.id);
        return [matching.slice(0, 1)];
      }

      if (q.startsWith('UPDATE password_reset_otps SET attempts = attempts + 1')) {
        const o = otps.find((x) => x.id === Number(params[0]));
        if (o) o.attempts += 1;
        return [{ affectedRows: o ? 1 : 0 }];
      }

      if (q.startsWith('UPDATE password_reset_otps SET reset_token_hash = ?')) {
        const o = otps.find((x) => x.id === Number(params[1]));
        if (o) o.reset_token_hash = params[0];
        return [{ affectedRows: o ? 1 : 0 }];
      }

      if (q.includes('SELECT id, user_id, expires_at, used_at FROM password_reset_otps')) {
        const [email, tokenHash] = params;
        const matching = otps
          .filter(
            (o) =>
              o.email === email &&
              o.reset_token_hash === tokenHash &&
              o.used_at === null
          )
          .sort((a, b) => b.id - a.id);
        return [matching.slice(0, 1)];
      }

      if (q.startsWith('UPDATE users SET password_hash = ?')) {
        const [hash, uid] = params;
        const u = users.find((x) => x.id === Number(uid));
        if (u) u.password_hash = hash;
        return [{ affectedRows: u ? 1 : 0 }];
      }

      if (q.startsWith('UPDATE password_reset_otps SET used_at = NOW()')) {
        const uid = Number(params[0]);
        const keepId = q.includes('id <> ?') ? Number(params[1]) : null;
        otps.forEach((o) => {
          if (o.user_id === uid && o.used_at === null && (keepId === null || o.id !== keepId)) {
            o.used_at = new Date();
          }
        });
        return [{ affectedRows: 1 }];
      }

      throw new Error(`Unhandled SQL in OTP mock pool: ${q}`);
    },
  };

  return { pool, users, otps };
}

test('Password Reset OTP Flow — Hashing, Throttling, Lockout, One-Time Use', async () => {
  const { pool, users, otps } = createOtpMockPool();
  const sentEmails = [];
  const service = createAuthService(() => pool, {
    sendMail: async ({ to, otp }) => {
      sentEmails.push({ to, otp });
    },
  });
  const controller = createAuthController(service);

  const invoke = async (fn, body) => {
    const req = { body };
    let statusCode = 200;
    let payload = null;
    let nextErr = null;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        payload = data;
        return this;
      },
    };
    await fn(req, res, (err) => {
      nextErr = err;
    });
    return { statusCode, payload, nextErr };
  };

  // 1. Anti-enumeration for unknown email
  const unknownRes = await invoke(controller.requestOtp, { email: 'nobody@example.com' });
  assert.equal(unknownRes.statusCode, 200);
  assert.equal(sentEmails.length, 0);

  // 2. Request OTP for active user -> hashed OTP stored, never plaintext
  const reqRes = await invoke(controller.requestOtp, { email: 'otpuser@example.com' });
  assert.equal(reqRes.statusCode, 200);
  assert.equal(sentEmails.length, 1);
  assert.match(sentEmails[0].otp, /^\d{6}$/);
  assert.notEqual(otps[0].otp_hash, sentEmails[0].otp);
  assert.equal('otp' in reqRes.payload, false);

  // 3. 60-second resend throttling
  const throttleRes = await invoke(controller.requestOtp, { email: 'otpuser@example.com' });
  assert.equal(throttleRes.nextErr?.statusCode, 429);

  // 4. Wrong OTP rejected & increments attempts
  const badOtpRes = await invoke(controller.verifyOtp, {
    email: 'otpuser@example.com',
    otp: '000000',
  });
  assert.equal(badOtpRes.nextErr?.statusCode, 400);
  assert.equal(otps[0].attempts, 1);

  // 5. Correct OTP returns resetToken
  const goodOtpRes = await invoke(controller.verifyOtp, {
    email: 'otpuser@example.com',
    otp: sentEmails[0].otp,
  });
  assert.equal(goodOtpRes.statusCode, 200);
  assert.ok(goodOtpRes.payload.resetToken);

  // 6. Reset password updates bcrypt hash & invalidates OTP (one-time use)
  const resetRes = await invoke(controller.resetPasswordWithOtp, {
    email: 'otpuser@example.com',
    resetToken: goodOtpRes.payload.resetToken,
    newPassword: 'NewSecurePassword!9',
  });
  assert.equal(resetRes.statusCode, 200);
  assert.notEqual(users[0].password_hash, 'old_hash');
  assert.ok(otps[0].used_at);

  // 7. Reusing same resetToken is rejected
  const reuseRes = await invoke(controller.resetPasswordWithOtp, {
    email: 'otpuser@example.com',
    resetToken: goodOtpRes.payload.resetToken,
    newPassword: 'AnotherPassword!9',
  });
  assert.equal(reuseRes.nextErr?.statusCode, 400);
});
