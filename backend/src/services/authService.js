import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { getPool } from '../config/db.js';
import { getConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { signAuthToken } from '../utils/jwt.js';
import { sendResetOtpEmail } from '../utils/mailer.js';

function hashSecretValue(raw) {
  const secret = process.env.JWT_SECRET || 'singerhire-otp-salt';
  return crypto.createHmac('sha256', secret).update(String(raw)).digest('hex');
}

function toSafeUser(row, singerProfile = null) {
  const user = {
    id: row.id,
    name: singerProfile?.stage_name || row.stage_name || row.name,
    fullName: row.name,
    email: row.email,
    mobile: row.mobile,
    role: row.role,
    city: row.city,
    accountStatus: row.account_status,
  };
  if (row.role === 'singer') {
    user.status =
      singerProfile?.approval_status || row.approval_status || 'Pending Review';
    user.reviewReason =
      singerProfile?.review_reason ?? row.review_reason ?? '';
    user.reviewedAt =
      singerProfile?.reviewed_at ?? row.reviewed_at ?? null;
  }
  return user;
}

export function createAuthService(dbPoolGetter = getPool, deps = {}) {
  const sendMail = deps.sendMail || sendResetOtpEmail;
  async function registerUser(data) {
    const pool = dbPoolGetter();
    const { bcryptRounds } = getConfig();

    const [existing] = await pool.query(
      'SELECT id, email, mobile FROM users WHERE email = ? OR mobile = ? LIMIT 1',
      [data.email, data.mobile]
    );
    if (existing.length > 0) {
      const msg =
        existing[0].email === data.email
          ? 'An account with this email already exists.'
          : 'An account with this mobile number already exists.';
      throw new AppError(msg, 409);
    }

    const passwordHash = await bcrypt.hash(data.password, bcryptRounds);
    const [result] = await pool.query(
      `INSERT INTO users (name, email, mobile, password_hash, role, city, account_status)
       VALUES (?, ?, ?, ?, 'user', ?, 'Active')`,
      [data.name, data.email, data.mobile, passwordHash, data.city]
    );

    const safeUser = {
      id: result.insertId,
      name: data.name,
      fullName: data.name,
      email: data.email,
      mobile: data.mobile,
      role: 'user',
      city: data.city,
      accountStatus: 'Active',
    };

    const { token } = signAuthToken(safeUser);
    return { token, user: safeUser };
  }

  async function registerSinger(data) {
    const pool = dbPoolGetter();
    const { bcryptRounds } = getConfig();
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      const [existing] = await conn.query(
        'SELECT id, email, mobile FROM users WHERE email = ? OR mobile = ? LIMIT 1',
        [data.email, data.mobile]
      );
      if (existing.length > 0) {
        const msg =
          existing[0].email === data.email
            ? 'An account with this email already exists.'
            : 'An account with this mobile number already exists.';
        throw new AppError(msg, 409);
      }

      const passwordHash = await bcrypt.hash(data.password, bcryptRounds);
      const [userRes] = await conn.query(
        `INSERT INTO users (name, email, mobile, password_hash, role, city, account_status)
         VALUES (?, ?, ?, ?, 'singer', ?, 'Active')`,
        [data.fullName, data.email, data.mobile, passwordHash, data.city]
      );

      const userId = userRes.insertId;
      await conn.query(
        `INSERT INTO singer_profiles (
          user_id, stage_name, primary_genre, additional_genres, languages,
          performance_type, experience_years, bio, location, social_link,
          event_types, starting_price, pricing_unit, service_description, approval_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review')`,
        [
          userId,
          data.stageName,
          data.primaryGenre,
          JSON.stringify(data.additionalGenres),
          JSON.stringify(data.languages),
          data.performanceType,
          data.experienceYears,
          data.bio,
          data.location,
          data.socialLink,
          JSON.stringify(data.eventTypes),
          data.startingPrice,
          data.pricingUnit,
          data.serviceDescription,
        ]
      );

      await conn.commit();

      const safeUser = {
        id: userId,
        name: data.stageName || data.fullName,
        fullName: data.fullName,
        email: data.email,
        mobile: data.mobile,
        role: 'singer',
        city: data.city,
        accountStatus: 'Active',
        status: 'Pending Review',
      };

      const { token } = signAuthToken(safeUser);
      return { token, user: safeUser };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async function login({ identifier, password }) {
    const MAX_LOGIN_ATTEMPTS = 4;
    const LOCK_DURATION_MS = 5 * 60 * 60 * 1000;
    const pool = dbPoolGetter();
    const hasTx = typeof pool.getConnection === 'function';
    const conn = hasTx ? await pool.getConnection() : pool;

    let row;
    try {
      if (hasTx) await conn.beginTransaction();

      const [rows] = await conn.query(
        `SELECT u.id, u.name, u.email, u.mobile, u.password_hash, u.role, u.city,
                u.account_status, u.failed_login_attempts, u.locked_until,
                sp.stage_name, sp.approval_status, sp.review_reason, sp.reviewed_at
         FROM users u
         LEFT JOIN singer_profiles sp ON sp.user_id = u.id
         WHERE u.email = ? OR u.mobile = ?
         LIMIT 1${hasTx ? ' FOR UPDATE' : ''}`,
        [identifier, identifier]
      );

      if (rows.length === 0) {
        if (hasTx) await conn.commit();
        throw new AppError('Invalid email/mobile or password.', 401);
      }

      row = rows[0];
      const nowMs = Date.now();
      const lockedUntilMs = row.locked_until
        ? new Date(row.locked_until).getTime()
        : 0;

      if (lockedUntilMs > nowMs) {
        if (hasTx) await conn.commit();
        const remainingSeconds = Math.max(
          1,
          Math.ceil((lockedUntilMs - nowMs) / 1000)
        );
        throw new AppError(
          'Account is temporarily locked due to multiple failed login attempts.',
          423,
          {
            code: 'ACCOUNT_LOCKED',
            lockedUntil: new Date(lockedUntilMs).toISOString(),
            remainingSeconds,
            _lockUserId: row.id,
          }
        );
      }

      const match = await bcrypt.compare(password, row.password_hash);
      if (!match) {
        const baseAttempts =
          lockedUntilMs > 0 && lockedUntilMs <= nowMs
            ? 0
            : Number(row.failed_login_attempts || 0);
        const nextAttempts = baseAttempts + 1;

        if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
          const lockUntilDate = new Date(nowMs + LOCK_DURATION_MS);
          await conn.query(
            'UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?',
            [MAX_LOGIN_ATTEMPTS, lockUntilDate, row.id]
          );
          if (hasTx) await conn.commit();
          throw new AppError(
            'Account locked for 5 hours due to 4 consecutive failed login attempts.',
            423,
            {
              code: 'ACCOUNT_LOCKED',
              lockedUntil: lockUntilDate.toISOString(),
              remainingSeconds: Math.ceil(LOCK_DURATION_MS / 1000),
              _lockUserId: row.id,
            }
          );
        }

        await conn.query(
          'UPDATE users SET failed_login_attempts = ?, locked_until = NULL WHERE id = ?',
          [nextAttempts, row.id]
        );
        if (hasTx) await conn.commit();
        throw new AppError('Invalid email/mobile or password.', 401);
      }

      if (Number(row.failed_login_attempts || 0) > 0 || row.locked_until) {
        await conn.query(
          'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?',
          [row.id]
        );
      }
      if (hasTx) await conn.commit();
    } catch (err) {
      if (hasTx) {
        try {
          await conn.rollback();
        } catch {
          // ignore rollback error after commit
        }
      }
      throw err;
    } finally {
      if (hasTx && typeof conn.release === 'function') {
        conn.release();
      }
    }

    if (row.account_status !== 'Active') {
      throw new AppError('Account is inactive or suspended.', 403);
    }

    if (row.role === 'singer') {
      const approvalStatus = row.approval_status || 'Pending Review';
      if (approvalStatus === 'Rejected') {
        throw new AppError(
          'Your singer profile application has been rejected by the admin.',
          403,
          { code: 'SINGER_REJECTED', approvalStatus: 'Rejected' }
        );
      }
      if (approvalStatus === 'Suspended') {
        throw new AppError('Account is inactive or suspended.', 403);
      }
      if (approvalStatus !== 'Approved') {
        throw new AppError(
          'Your singer profile is currently pending admin approval.',
          403,
          { code: 'SINGER_PENDING_APPROVAL', approvalStatus }
        );
      }
    }

    const safeUser = toSafeUser(row);
    const { token } = signAuthToken(safeUser);
    return { token, user: safeUser };
  }

  async function getLockStatus(userId) {
    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) {
      return { locked: false };
    }
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      'SELECT locked_until FROM users WHERE id = ? LIMIT 1',
      [id]
    );
    if (rows.length === 0 || !rows[0].locked_until) {
      return { locked: false };
    }
    const nowMs = Date.now();
    const lockedUntilMs = new Date(rows[0].locked_until).getTime();
    if (lockedUntilMs <= nowMs) {
      return { locked: false };
    }
    return {
      locked: true,
      lockedUntil: new Date(lockedUntilMs).toISOString(),
      remainingSeconds: Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000)),
    };
  }

  async function logout(jti, expUnixSeconds) {
    const pool = dbPoolGetter();
    const expiresAt = expUnixSeconds
      ? new Date(expUnixSeconds * 1000)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await pool.query(
      'INSERT IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)',
      [jti, expiresAt]
    );
    await pool.query('DELETE FROM revoked_tokens WHERE expires_at < NOW()');
  }

  async function requestPasswordReset({ isEmail, identifier }) {
    const pool = dbPoolGetter();
    const field = isEmail ? 'email' : 'mobile';
    const [rows] = await pool.query(
      `SELECT id, account_status FROM users WHERE ${field} = ? LIMIT 1`,
      [identifier]
    );

    if (rows.length === 0) {
      throw new AppError(
        'No registered account found for that email or mobile number.',
        404
      );
    }

    if (rows[0].account_status !== 'Active') {
      throw new AppError(
        'Your account is suspended. Please contact support.',
        403
      );
    }

    return {
      message:
        'Password reset instructions have been prepared for your registered account.',
    };
  }

  async function requestOtp({ email }) {
    const pool = dbPoolGetter();
    const genericMsg =
      'If an active account exists for that email, a verification code has been sent.';

    const [users] = await pool.query(
      'SELECT id, account_status FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (users.length === 0 || users[0].account_status !== 'Active') {
      // Do not reveal whether the email exists
      return { message: genericMsg };
    }

    const userId = users[0].id;
    const [recent] = await pool.query(
      `SELECT id, created_at FROM password_reset_otps
       WHERE user_id = ? AND used_at IS NULL AND created_at > DATE_SUB(NOW(), INTERVAL 60 SECOND)
       ORDER BY id DESC LIMIT 1`,
      [userId]
    );
    if (recent.length > 0) {
      const createdMs = new Date(recent[0].created_at).getTime();
      const elapsedSec = Number.isFinite(createdMs)
        ? Math.max(0, Math.floor((Date.now() - createdMs) / 1000))
        : 0;
      const remainingSeconds = Math.max(1, 60 - elapsedSec);
      throw new AppError(
        `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
        429,
        { code: 'OTP_COOLDOWN', remainingSeconds }
      );
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashSecretValue(otp);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    const [ins] = await pool.query(
      `INSERT INTO password_reset_otps (user_id, email, otp_hash, expires_at)
       VALUES (?, ?, ?, ?)`,
      [userId, email, otpHash, expiresAt]
    );

    try {
      await sendMail({ to: email, otp });
      await pool.query(
        "UPDATE password_reset_otps SET used_at = NOW(), otp_hash = '' WHERE user_id = ? AND id <> ? AND used_at IS NULL",
        [userId, ins.insertId]
      );
    } catch (err) {
      await pool.query('DELETE FROM password_reset_otps WHERE id = ?', [
        ins.insertId,
      ]);
      throw err;
    }
    return { message: genericMsg };
  }

  async function verifyOtp({ email, otp }) {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      `SELECT id, user_id, otp_hash, attempts, expires_at, used_at
       FROM password_reset_otps
       WHERE email = ? AND used_at IS NULL
       ORDER BY id DESC LIMIT 1`,
      [email]
    );

    if (rows.length === 0) {
      throw new AppError('Invalid or expired verification code.', 400);
    }

    const record = rows[0];
    if (new Date(record.expires_at).getTime() <= Date.now()) {
      await pool.query(
        "UPDATE password_reset_otps SET used_at = NOW(), otp_hash = '' WHERE id = ?",
        [record.id]
      );
      throw new AppError('Verification code has expired. Request a new one.', 400, {
        code: 'OTP_EXPIRED',
      });
    }
    if (Number(record.attempts) >= 5) {
      await pool.query(
        "UPDATE password_reset_otps SET used_at = NOW(), otp_hash = '' WHERE id = ?",
        [record.id]
      );
      throw new AppError(
        'Too many incorrect attempts. Please request a new OTP.',
        429,
        { code: 'OTP_INVALIDATED', remainingAttempts: 0 }
      );
    }

    const providedHash = hashSecretValue(otp);
    if (providedHash !== record.otp_hash) {
      const nextAttempts = Number(record.attempts) + 1;
      const remainingAttempts = Math.max(0, 5 - nextAttempts);
      if (nextAttempts >= 5) {
        await pool.query(
          "UPDATE password_reset_otps SET attempts = ?, used_at = NOW(), otp_hash = '' WHERE id = ?",
          [nextAttempts, record.id]
        );
        throw new AppError(
          'Too many incorrect attempts. This OTP has been invalidated. Please request a new OTP.',
          429,
          { code: 'OTP_INVALIDATED', remainingAttempts: 0 }
        );
      }
      await pool.query(
        'UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id = ?',
        [record.id]
      );
      throw new AppError('Incorrect verification code.', 400, {
        code: 'OTP_INVALID',
        remainingAttempts,
      });
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    const resetTokenHash = hashSecretValue(resetToken);
    await pool.query(
      "UPDATE password_reset_otps SET reset_token_hash = ?, otp_hash = '' WHERE id = ?",
      [resetTokenHash, record.id]
    );

    return { resetToken };
  }

  async function resetPasswordWithOtp({ email, resetToken, newPassword }) {
    const pool = dbPoolGetter();
    const { bcryptRounds } = getConfig();
    const tokenHash = hashSecretValue(resetToken);

    const [rows] = await pool.query(
      `SELECT id, user_id, expires_at, used_at
       FROM password_reset_otps
       WHERE email = ? AND reset_token_hash = ? AND used_at IS NULL
       ORDER BY id DESC LIMIT 1`,
      [email, tokenHash]
    );

    if (rows.length === 0) {
      throw new AppError('Invalid or already used password reset session.', 400);
    }

    const record = rows[0];
    if (new Date(record.expires_at).getTime() <= Date.now()) {
      throw new AppError('Reset session has expired. Request a new OTP.', 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, bcryptRounds);
    await pool.query(
      'UPDATE users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?',
      [passwordHash, record.user_id]
    );
    await pool.query(
      'UPDATE password_reset_otps SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL',
      [record.user_id]
    );

    return {
      message:
        'Password updated successfully. Please sign in with your new password.',
    };
  }

  async function changePassword(userId, currentPassword, newPassword) {
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      throw new AppError(
        'Current password and a new password (min 6 characters) are required.',
        400
      );
    }
    const pool = dbPoolGetter();
    const { bcryptRounds } = getConfig();
    const [rows] = await pool.query(
      'SELECT id, password_hash FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (rows.length === 0) {
      throw new AppError('User account not found.', 404);
    }
    const match = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!match) {
      throw new AppError('Current password is incorrect.', 401);
    }
    const nextHash = await bcrypt.hash(newPassword, bcryptRounds);
    await pool.query(
      'UPDATE users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?',
      [nextHash, userId]
    );
    return { message: 'Password updated successfully.' };
  }

  return {
    registerUser,
    registerSinger,
    login,
    getLockStatus,
    logout,
    requestPasswordReset,
    requestOtp,
    verifyOtp,
    resetPasswordWithOtp,
    changePassword,
  };
}

export const authService = createAuthService();
