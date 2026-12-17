import bcrypt from 'bcrypt';
import { getPool } from '../config/db.js';
import { getConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { signAuthToken } from '../utils/jwt.js';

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
  }
  return user;
}

export function createAuthService(dbPoolGetter = getPool) {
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
              sp.stage_name, sp.approval_status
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

  return {
    registerUser,
    registerSinger,
    login,
    logout,
    requestPasswordReset,
  };
}

export const authService = createAuthService();
