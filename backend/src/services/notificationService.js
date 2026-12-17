import { getPool } from '../config/db.js';
import { AppError } from '../utils/errors.js';

export async function createNotification(
  dbOrConn,
  { recipientUserId, type, title, message, link = '', dedupeKey = null }
) {
  if (!recipientUserId) return;
  await dbOrConn.query(
    `INSERT IGNORE INTO notifications (recipient_user_id, type, title, message, link, dedupe_key)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      recipientUserId,
      String(type || 'system').slice(0, 60),
      String(title || '').slice(0, 180),
      String(message || '').slice(0, 500),
      String(link || '').slice(0, 255),
      dedupeKey ? String(dedupeKey).slice(0, 120) : null,
    ]
  );
}

export function createNotificationService(dbPoolGetter = getPool) {
  async function listForUser(userId) {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      `SELECT id, type, title, message, link, is_read, created_at
       FROM notifications
       WHERE recipient_user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 50`,
      [userId]
    );
    return rows.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      message: r.message,
      link: r.link || '',
      isRead: Boolean(r.is_read),
      createdAt: r.created_at,
    }));
  }

  async function markRead(notificationId, userId) {
    const pool = dbPoolGetter();
    const [res] = await pool.query(
      `UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_user_id = ?`,
      [notificationId, userId]
    );
    if (res.affectedRows === 0) {
      throw new AppError('Notification not found.', 404);
    }
  }

  async function markAllRead(userId) {
    const pool = dbPoolGetter();
    await pool.query(
      `UPDATE notifications SET is_read = 1 WHERE recipient_user_id = ? AND is_read = 0`,
      [userId]
    );
  }

  return {
    listForUser,
    markRead,
    markAllRead,
  };
}
