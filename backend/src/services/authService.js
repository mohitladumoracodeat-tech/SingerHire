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
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.mobile, u.password_hash, u.role, u.city, u.account_status,
              sp.stage_name, sp.approval_status, sp.review_reason, sp.reviewed_at
       FROM users u
       LEFT JOIN singer_profiles sp ON sp.user_id = u.id
       WHERE u.email = ? OR u.mobile = ?
       LIMIT 1`,
      [identifier, identifier]
    );

    if (rows.length === 0) {
      throw new AppError('Invalid email/mobile or password.', 401);
    }

    const row = rows[0];
    const match = await bcrypt.compare(password, row.password_hash);
    if (!match) {
      throw new AppError('Invalid email/mobile or password.', 401);
    }

    if (row.account_status !== 'Active') {
      throw new AppError('Account is inactive or suspended.', 403);
    }

    const safeUser = toSafeUser(row);
    const { token } = signAuthToken(safeUser);
    return { token, user: safeUser };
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
      throw new AppError(
        'Please wait 60 seconds before requesting another OTP.',
        429
      );
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashSecretValue(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await pool.query(
      `INSERT INTO password_reset_otps (user_id, email, otp_hash, expires_at)
       VALUES (?, ?, ?, ?)`,
      [userId, email, otpHash, expiresAt]
    );

    await sendMail({ to: email, otp });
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
      throw new AppError('Verification code has expired. Request a new one.', 400);
    }
    if (Number(record.attempts) >= 5) {
      throw new AppError(
        'Too many incorrect attempts. Please request a new OTP.',
        429
      );
    }

    const providedHash = hashSecretValue(otp);
    if (providedHash !== record.otp_hash) {
      await pool.query(
        'UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id = ?',
        [record.id]
      );
      throw new AppError('Incorrect verification code.', 400);
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    const resetTokenHash = hashSecretValue(resetToken);
    await pool.query(
      'UPDATE password_reset_otps SET reset_token_hash = ? WHERE id = ?',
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
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [
      passwordHash,
      record.user_id,
    ]);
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
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [
      nextHash,
      userId,
    ]);
    return { message: 'Password updated successfully.' };
  }

  return {
    registerUser,
    registerSinger,
    login,
    logout,
    requestPasswordReset,
    requestOtp,
    verifyOtp,
    resetPasswordWithOtp,
    changePassword,
  };
}

export const authService = createAuthService();
