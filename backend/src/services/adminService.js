import { getPool } from '../config/db.js';
import { AppError } from '../utils/errors.js';
import { createNotification } from './notificationService.js';

function parseJsonArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toAdminSingerDto(row) {
  return {
    id: row.user_id,
    profileId: row.profile_id,
    name: row.stage_name || row.full_name,
    stageName: row.stage_name || row.full_name,
    fullName: row.full_name,
    email: row.email,
    mobile: row.mobile,
    city: row.city,
    accountStatus: row.account_status,
    primaryGenre: row.primary_genre,
    genres: [row.primary_genre, ...parseJsonArray(row.additional_genres)].filter(
      Boolean
    ),
    languages: parseJsonArray(row.languages),
    performanceType: row.performance_type || 'Solo',
    experienceYears: Number(row.experience_years || 0),
    bio: row.bio || '',
    location: row.location || '',
    socialLink: row.social_link || '',
    eventTypes: parseJsonArray(row.event_types),
    startingPrice: Number(row.starting_price || 0),
    pricingUnit: row.pricing_unit || 'Per Event',
    serviceDescription: row.service_description || '',
    status: row.approval_status || 'Pending Review',
    verified: row.approval_status === 'Approved',
    reviewReason: row.review_reason || '',
    reviewedBy: row.reviewed_by || null,
    reviewedByName: row.reviewed_by_name || '',
    reviewedAt: row.reviewed_at || null,
    createdAt: row.created_at,
  };
}

export function createAdminService(dbPoolGetter = getPool) {
  async function listSingers() {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      `SELECT u.id AS user_id, u.name AS full_name, u.email, u.mobile, u.city,
              u.account_status, u.created_at,
              sp.id AS profile_id, sp.stage_name, sp.primary_genre,
              sp.additional_genres, sp.languages, sp.performance_type,
              sp.experience_years, sp.bio, sp.location, sp.social_link,
              sp.event_types, sp.starting_price, sp.pricing_unit,
              sp.service_description, sp.approval_status, sp.review_reason,
              sp.reviewed_by, sp.reviewed_at,
              reviewer.name AS reviewed_by_name
       FROM users u
       INNER JOIN singer_profiles sp ON sp.user_id = u.id
       LEFT JOIN users reviewer ON reviewer.id = sp.reviewed_by
       WHERE u.role = 'singer'
       ORDER BY u.created_at DESC, u.id DESC`
    );
    return rows.map(toAdminSingerDto);
  }

  async function updateSingerApproval(singerUserId, adminUserId, status, reason) {
    const pool = dbPoolGetter();
    const [existing] = await pool.query(
      `SELECT sp.id, sp.user_id
       FROM singer_profiles sp
       INNER JOIN users u ON u.id = sp.user_id
       WHERE sp.user_id = ? AND u.role = 'singer'
       LIMIT 1`,
      [singerUserId]
    );
    if (existing.length === 0) {
      throw new AppError('Singer application not found.', 404);
    }

    await pool.query(
      `UPDATE singer_profiles
       SET approval_status = ?,
           review_reason = ?,
           reviewed_by = ?,
           reviewed_at = NOW()
       WHERE user_id = ?`,
      [status, reason || null, adminUserId, singerUserId]
    );

    const [rows] = await pool.query(
      `SELECT u.id AS user_id, u.name AS full_name, u.email, u.mobile, u.city,
              u.account_status, u.created_at,
              sp.id AS profile_id, sp.stage_name, sp.primary_genre,
              sp.additional_genres, sp.languages, sp.performance_type,
              sp.experience_years, sp.bio, sp.location, sp.social_link,
              sp.event_types, sp.starting_price, sp.pricing_unit,
              sp.service_description, sp.approval_status, sp.review_reason,
              sp.reviewed_by, sp.reviewed_at,
              reviewer.name AS reviewed_by_name
       FROM users u
       INNER JOIN singer_profiles sp ON sp.user_id = u.id
       LEFT JOIN users reviewer ON reviewer.id = sp.reviewed_by
       WHERE u.id = ?
       LIMIT 1`,
      [singerUserId]
    );
    const singer = toAdminSingerDto(rows[0]);
    await createNotification(pool, {
      recipientUserId: singerUserId,
      type: 'singer_approval',
      title: `Singer Application ${status}`,
      message:
        status === 'Approved'
          ? 'Congratulations! Your singer profile has been approved and is now live.'
          : `Your singer profile status was updated to ${status}.${reason ? ` Reason: ${reason}` : ''}`,
      link: status === 'Approved' ? '/singer/dashboard' : '/singer/pending-approval',
      dedupeKey: `approval_${singerUserId}_${status}_${Date.now()}`,
    }).catch(() => {});
    return singer;
  }

  async function getDashboardStats() {
    const pool = dbPoolGetter();
    const [[userCount]] = await pool.query(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'user'"
    );
    const [[singerCount]] = await pool.query(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'singer'"
    );
    const [[pendingCount]] = await pool.query(
      "SELECT COUNT(*) AS total FROM singer_profiles WHERE approval_status IN ('Pending Review', 'Changes Requested')"
    );
    const [[reqCount]] = await pool.query(
      'SELECT COUNT(*) AS total FROM hiring_requests'
    );
    const [[revCount]] = await pool.query(
      'SELECT COUNT(*) AS total FROM reviews'
    );
    const [statusBreakdown] = await pool.query(
      'SELECT status, COUNT(*) AS count FROM hiring_requests GROUP BY status'
    );
    return {
      totalUsers: Number(userCount?.total || 0),
      totalSingers: Number(singerCount?.total || 0),
      pendingApprovals: Number(pendingCount?.total || 0),
      totalRequests: Number(reqCount?.total || 0),
      totalReviews: Number(revCount?.total || 0),
      requestStatusBreakdown: statusBreakdown,
    };
  }

  async function listUsers() {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      `SELECT id, name, email, mobile, role, city, account_status, created_at
       FROM users
       ORDER BY created_at DESC, id DESC`
    );
    return rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      mobile: u.mobile,
      role: u.role,
      city: u.city,
      accountStatus: u.account_status,
      createdAt: u.created_at,
    }));
  }

  async function updateUserAccountStatus(userId, accountStatus) {
    if (!['Active', 'Inactive', 'Suspended'].includes(accountStatus)) {
      throw new AppError('Invalid account status.', 400);
    }
    const pool = dbPoolGetter();
    const [upd] = await pool.query(
      'UPDATE users SET account_status = ? WHERE id = ?',
      [accountStatus, userId]
    );
    if (upd.affectedRows === 0) {
      throw new AppError('User not found.', 404);
    }
    const [rows] = await pool.query(
      'SELECT id, name, email, mobile, role, city, account_status, created_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    return rows[0];
  }

  async function listCategories() {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      'SELECT id, name, type, active, created_at FROM categories ORDER BY type ASC, name ASC'
    );
    return rows.map((c) => ({ ...c, active: Boolean(c.active) }));
  }

  async function createCategory({ name, type }) {
    const cleanName = String(name || '').trim();
    const cleanType = String(type || 'Genre').trim();
    if (!cleanName) throw new AppError('Category name is required.', 400);
    const pool = dbPoolGetter();
    const [res] = await pool.query(
      'INSERT INTO categories (name, type, active) VALUES (?, ?, 1)',
      [cleanName, cleanType]
    );
    const [rows] = await pool.query(
      'SELECT id, name, type, active, created_at FROM categories WHERE id = ? LIMIT 1',
      [res.insertId]
    );
    return { ...rows[0], active: Boolean(rows[0].active) };
  }

  async function updateCategory(id, { name, type, active }) {
    const pool = dbPoolGetter();
    const [existing] = await pool.query(
      'SELECT * FROM categories WHERE id = ? LIMIT 1',
      [id]
    );
    if (existing.length === 0) throw new AppError('Category not found.', 404);
    const cur = existing[0];
    await pool.query(
      'UPDATE categories SET name = ?, type = ?, active = ? WHERE id = ?',
      [
        name !== undefined ? String(name).trim() : cur.name,
        type !== undefined ? String(type).trim() : cur.type,
        active !== undefined ? (active ? 1 : 0) : cur.active,
        id,
      ]
    );
    const [rows] = await pool.query(
      'SELECT id, name, type, active, created_at FROM categories WHERE id = ? LIMIT 1',
      [id]
    );
    return { ...rows[0], active: Boolean(rows[0].active) };
  }

  async function getSetting(key) {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      'SELECT setting_value FROM platform_settings WHERE setting_key = ? LIMIT 1',
      [key]
    );
    if (rows.length === 0) return null;
    const raw = rows[0].setting_value;
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }
    return raw;
  }

  async function saveSetting(key, value, adminId) {
    const pool = dbPoolGetter();
    await pool.query(
      `INSERT INTO platform_settings (setting_key, setting_value, updated_by)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
      [key, JSON.stringify(value ?? {}), adminId]
    );
    return value;
  }

  return {
    listSingers,
    updateSingerApproval,
    getDashboardStats,
    listUsers,
    updateUserAccountStatus,
    listCategories,
    createCategory,
    updateCategory,
    getSetting,
    saveSetting,
  };
}
