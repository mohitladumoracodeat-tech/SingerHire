import crypto from 'node:crypto';
import { getPool } from '../config/db.js';
import { getConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { createNotification } from './notificationService.js';

function parseAuditLog(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toPaymentDto(row) {
  if (!row) return null;
  return {
    id: row.id,
    bookingId: row.booking_id,
    bookingReference: row.booking_reference || '',
    bookingStatus: row.booking_status || '',
    eventType: row.event_type || '',
    eventDate: row.event_date ? String(row.event_date).slice(0, 10) : '',
    userId: row.user_id,
    userName: row.user_name || '',
    singerUserId: row.singer_user_id,
    singerName: row.singer_name || '',
    amount: Number(row.amount || 0),
    currency: row.currency || 'INR',
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    paymentProvider: row.payment_provider || '',
    transactionReference: row.transaction_reference || '',
    isTest: Boolean(row.is_test),
    confirmedBy: row.confirmed_by || null,
    auditLog: parseAuditLog(row.audit_log),
    createdAt: row.created_at,
    paidAt: row.paid_at,
    updatedAt: row.updated_at,
  };
}

async function notifyFirstAdmin(conn, payload) {
  try {
    const [admins] = await conn.query(
      "SELECT id FROM users WHERE role = 'admin' AND account_status = 'Active' ORDER BY id ASC LIMIT 1"
    );
    if (admins && admins.length > 0) {
      await createNotification(conn, {
        ...payload,
        recipientUserId: admins[0].id,
      });
    }
  } catch {
    // non-fatal notification error
  }
}

export function createPaymentService(dbPoolGetter = getPool) {
  async function simulateDemoPayment(bookingId, userId) {
    const { allowDemoPayments } = getConfig();
    if (!allowDemoPayments) {
      throw new AppError(
        'Demo payment simulation is disabled in production.',
        403
      );
    }

    const pool = dbPoolGetter();
    const hasTx = typeof pool.getConnection === 'function';
    const conn = hasTx ? await pool.getConnection() : pool;

    try {
      if (hasTx) await conn.beginTransaction();

      const [rows] = await conn.query(
        `SELECT p.*, hr.reference AS booking_reference, hr.status AS booking_status,
                hr.singer_name, hr.event_type, hr.event_date, u.name AS user_name
         FROM payments p
         INNER JOIN hiring_requests hr ON hr.id = p.booking_id
         INNER JOIN users u ON u.id = p.user_id
         WHERE p.booking_id = ?
         LIMIT 1${hasTx ? ' FOR UPDATE' : ''}`,
        [bookingId]
      );

      if (rows.length === 0) {
        throw new AppError('Payment record not found for this booking.', 404);
      }

      const row = rows[0];
      if (Number(row.user_id) !== Number(userId)) {
        throw new AppError(
          'You do not have permission to pay for this booking.',
          403
        );
      }

      if (row.payment_method !== 'online_demo') {
        throw new AppError(
          'Demo simulation is only allowed for Online Payment (Demo Mode) bookings.',
          400
        );
      }

      if (['Cancelled', 'Rejected'].includes(row.booking_status)) {
        throw new AppError(
          `Cannot pay for a ${row.booking_status.toLowerCase()} booking.`,
          400
        );
      }

      if (row.payment_status === 'paid') {
        throw new AppError(
          'Payment has already been completed for this booking.',
          409
        );
      }

      if (row.payment_status !== 'pending') {
        throw new AppError(
          `Cannot simulate payment when status is ${row.payment_status}.`,
          400
        );
      }

      const txRef = `DEMO-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const nextLog = [
        ...parseAuditLog(row.audit_log),
        {
          action: 'Demo Payment Simulated',
          provider: 'demo',
          transactionReference: txRef,
          amount: Number(row.amount || 0),
          at: new Date().toISOString(),
        },
      ];

      await conn.query(
        `UPDATE payments
         SET payment_status = 'paid',
             payment_provider = 'demo',
             is_test = 1,
             transaction_reference = ?,
             paid_at = NOW(),
             audit_log = ?
         WHERE id = ? AND payment_status = 'pending'`,
        [txRef, JSON.stringify(nextLog), row.id]
      );

      await createNotification(conn, {
        recipientUserId: row.user_id,
        type: 'payment_demo_success',
        title: 'Payment Successful (Demo)',
        message: `Demo payment of ₹${Number(row.amount || 0).toLocaleString('en-IN')} completed for ${row.booking_reference}.`,
        link: `/user/requests/${row.booking_id}`,
        dedupeKey: `pay_demo_user_${row.id}`,
      }).catch(() => {});

      if (row.singer_user_id) {
        await createNotification(conn, {
          recipientUserId: row.singer_user_id,
          type: 'payment_demo_received',
          title: 'User Completed Demo Payment',
          message: `${row.user_name} completed a demo payment for ${row.booking_reference}.`,
          link: '/singer/enquiries',
          dedupeKey: `pay_demo_singer_${row.id}`,
        }).catch(() => {});
      }

      await notifyFirstAdmin(conn, {
        type: 'payment_updated',
        title: 'Payment Status Updated',
        message: `Demo payment completed for ${row.booking_reference} (${txRef}).`,
        link: '/admin/payments',
        dedupeKey: `pay_demo_admin_${row.id}`,
      });

      const [updated] = await conn.query(
        `SELECT p.*, hr.reference AS booking_reference, hr.status AS booking_status,
                hr.singer_name, hr.event_type, hr.event_date, u.name AS user_name
         FROM payments p
         INNER JOIN hiring_requests hr ON hr.id = p.booking_id
         INNER JOIN users u ON u.id = p.user_id
         WHERE p.id = ? LIMIT 1`,
        [row.id]
      );

      if (hasTx) await conn.commit();
      return toPaymentDto(updated[0]);
    } catch (err) {
      if (hasTx) {
        try {
          await conn.rollback();
        } catch {
          // ignore
        }
      }
      throw err;
    } finally {
      if (hasTx && typeof conn.release === 'function') conn.release();
    }
  }

  async function confirmOfflinePayment(bookingId, singerUserId, confirmed) {
    if (confirmed !== true) {
      throw new AppError(
        'Please confirm that you have received the offline payment.',
        400
      );
    }

    const pool = dbPoolGetter();
    const hasTx = typeof pool.getConnection === 'function';
    const conn = hasTx ? await pool.getConnection() : pool;

    try {
      if (hasTx) await conn.beginTransaction();

      const [rows] = await conn.query(
        `SELECT p.*, hr.reference AS booking_reference, hr.status AS booking_status,
                hr.singer_key, hr.singer_name, hr.event_type, hr.event_date, u.name AS user_name
         FROM payments p
         INNER JOIN hiring_requests hr ON hr.id = p.booking_id
         INNER JOIN users u ON u.id = p.user_id
         WHERE p.booking_id = ?
         LIMIT 1${hasTx ? ' FOR UPDATE' : ''}`,
        [bookingId]
      );

      if (rows.length === 0) {
        throw new AppError('Payment record not found for this booking.', 404);
      }

      const row = rows[0];
      const isOwner =
        (row.singer_user_id !== null &&
          Number(row.singer_user_id) === Number(singerUserId)) ||
        String(row.singer_key) === String(singerUserId);

      if (!isOwner) {
        throw new AppError(
          'You do not have permission to confirm payment for this booking.',
          403
        );
      }

      if (row.payment_method !== 'offline') {
        throw new AppError(
          'Only offline payments can be confirmed manually by the singer.',
          400
        );
      }

      if (row.payment_status === 'paid') {
        throw new AppError(
          'Offline payment has already been confirmed for this booking.',
          409
        );
      }

      if (row.payment_status !== 'pending') {
        throw new AppError(
          `Cannot confirm offline payment when status is ${row.payment_status}.`,
          400
        );
      }

      const txRef = `OFFLINE-${row.booking_reference}`;
      const nextLog = [
        ...parseAuditLog(row.audit_log),
        {
          action: 'Offline Payment Confirmed',
          confirmedBy: singerUserId,
          transactionReference: txRef,
          amount: Number(row.amount || 0),
          at: new Date().toISOString(),
        },
      ];

      await conn.query(
        `UPDATE payments
         SET payment_status = 'paid',
             payment_provider = 'offline',
             is_test = 0,
             confirmed_by = ?,
             transaction_reference = ?,
             paid_at = NOW(),
             audit_log = ?
         WHERE id = ? AND payment_status = 'pending'`,
        [singerUserId, txRef, JSON.stringify(nextLog), row.id]
      );

      await createNotification(conn, {
        recipientUserId: row.user_id,
        type: 'payment_offline_confirmed',
        title: 'Offline Payment Confirmed',
        message: `${row.singer_name} confirmed receipt of your offline payment for ${row.booking_reference}.`,
        link: `/user/requests/${row.booking_id}`,
        dedupeKey: `pay_off_user_${row.id}`,
      }).catch(() => {});

      await notifyFirstAdmin(conn, {
        type: 'payment_updated',
        title: 'Payment Status Updated',
        message: `Singer confirmed offline payment for ${row.booking_reference}.`,
        link: '/admin/payments',
        dedupeKey: `pay_off_admin_${row.id}`,
      });

      const [updated] = await conn.query(
        `SELECT p.*, hr.reference AS booking_reference, hr.status AS booking_status,
                hr.singer_name, hr.event_type, hr.event_date, u.name AS user_name
         FROM payments p
         INNER JOIN hiring_requests hr ON hr.id = p.booking_id
         INNER JOIN users u ON u.id = p.user_id
         WHERE p.id = ? LIMIT 1`,
        [row.id]
      );

      if (hasTx) await conn.commit();
      return toPaymentDto(updated[0]);
    } catch (err) {
      if (hasTx) {
        try {
          await conn.rollback();
        } catch {
          // ignore
        }
      }
      throw err;
    } finally {
      if (hasTx && typeof conn.release === 'function') conn.release();
    }
  }

  async function listUserPayments(userId) {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      `SELECT p.*, hr.reference AS booking_reference, hr.status AS booking_status,
              hr.singer_name, hr.event_type, hr.event_date, u.name AS user_name
       FROM payments p
       INNER JOIN hiring_requests hr ON hr.id = p.booking_id
       INNER JOIN users u ON u.id = p.user_id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC, p.id DESC`,
      [userId]
    );
    return rows.map(toPaymentDto);
  }

  async function listSingerPayments(singerUserId) {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      `SELECT p.*, hr.reference AS booking_reference, hr.status AS booking_status,
              hr.singer_name, hr.event_type, hr.event_date, u.name AS user_name
       FROM payments p
       INNER JOIN hiring_requests hr ON hr.id = p.booking_id
       INNER JOIN users u ON u.id = p.user_id
       WHERE p.singer_user_id = ? OR hr.singer_key = ?
       ORDER BY p.created_at DESC, p.id DESC`,
      [singerUserId, String(singerUserId)]
    );
    return rows.map(toPaymentDto);
  }

  async function listAdminPayments() {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      `SELECT p.*, hr.reference AS booking_reference, hr.status AS booking_status,
              hr.singer_name, hr.event_type, hr.event_date, u.name AS user_name
       FROM payments p
       INNER JOIN hiring_requests hr ON hr.id = p.booking_id
       INNER JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC, p.id DESC`
    );
    const payments = rows.map(toPaymentDto);

    const summary = {
      totalPayments: payments.length,
      pendingOfflineCount: payments.filter(
        (p) => p.paymentMethod === 'offline' && p.paymentStatus === 'pending'
      ).length,
      confirmedOfflineCount: payments.filter(
        (p) => p.paymentMethod === 'offline' && p.paymentStatus === 'paid' && !p.isTest
      ).length,
      confirmedOfflineRevenue: payments
        .filter((p) => p.paymentMethod === 'offline' && p.paymentStatus === 'paid' && !p.isTest)
        .reduce((sum, p) => sum + p.amount, 0),
      demoPaidCount: payments.filter(
        (p) => p.isTest && p.paymentStatus === 'paid'
      ).length,
      demoPaidAmount: payments
        .filter((p) => p.isTest && p.paymentStatus === 'paid')
        .reduce((sum, p) => sum + p.amount, 0),
    };

    return { payments, summary };
  }

  return {
    simulateDemoPayment,
    confirmOfflinePayment,
    listUserPayments,
    listSingerPayments,
    listAdminPayments,
  };
}
