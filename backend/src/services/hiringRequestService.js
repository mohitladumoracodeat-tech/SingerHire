import crypto from 'node:crypto';
import { getPool } from '../config/db.js';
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

function formatDateOnly(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

function toHiringRequestDto(row) {
  return {
    id: row.id,
    reference: row.reference,
    userId: row.user_id,
    singerUserId: row.singer_user_id,
    singerId: row.singer_key,
    singerName: row.singer_name,
    singerCity: row.singer_city,
    eventType: row.event_type,
    eventDate: formatDateOnly(row.event_date),
    startTime: row.start_time || '',
    duration: row.duration || '',
    venueName: row.venue_name,
    city: row.city,
    venueAddress: row.venue_address || '',
    expectedAudience: row.expected_audience || '',
    budgetRange: row.budget_range || '',
    requiredLanguage: row.required_language || '',
    specialRequirements: row.special_requirements || '',
    contactDetails: row.contact_details,
    status: row.status,
    cancellationReason: row.cancellation_reason || '',
    rejectionReason: row.rejection_reason || '',
    singerNote: row.singer_note || '',
    adminReason: row.admin_reason || '',
    auditLog: parseAuditLog(row.audit_log),
    submittedAt: formatDateOnly(row.created_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isSingerOwner(row, userId) {
  return (
    (row.singer_user_id !== null &&
      Number(row.singer_user_id) === Number(userId)) ||
    String(row.singer_key) === String(userId)
  );
}

export function createHiringRequestService(dbPoolGetter = getPool) {
  async function createRequest(userId, data) {
    const pool = dbPoolGetter();

    let singerUserId = null;
    let resolvedSingerName = data.singerName;
    let resolvedSingerCity = data.singerCity;

    const numericSingerId = Number(data.singerKey);
    if (Number.isInteger(numericSingerId) && numericSingerId > 0) {
      const [singerRows] = await pool.query(
        `SELECT u.id, u.city, sp.stage_name, u.name
         FROM users u
         LEFT JOIN singer_profiles sp ON sp.user_id = u.id
         WHERE u.id = ? AND u.role = 'singer'
         LIMIT 1`,
        [numericSingerId]
      );
      if (singerRows.length > 0) {
        singerUserId = singerRows[0].id;
        resolvedSingerName =
          singerRows[0].stage_name || singerRows[0].name || resolvedSingerName;
        resolvedSingerCity = singerRows[0].city || resolvedSingerCity;
      }
    }

    if (!resolvedSingerName || !resolvedSingerCity) {
      throw new AppError('Valid singer name and city are required.', 400);
    }

    const year = new Date().getFullYear();
    const suffix = crypto.randomInt(100000, 999999);
    const reference = `SH-${year}-${suffix}`;
    const initialLog = [
      {
        action: 'Request Submitted',
        reason: 'Created by user',
        at: new Date().toISOString().slice(0, 10),
      },
    ];

    const [result] = await pool.query(
      `INSERT INTO hiring_requests (
        reference, user_id, singer_user_id, singer_key, singer_name, singer_city,
        event_type, event_date, start_time, duration, venue_name, city,
        venue_address, expected_audience, budget_range, required_language,
        special_requirements, contact_details, status, audit_log
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`,
      [
        reference,
        userId,
        singerUserId,
        data.singerKey,
        resolvedSingerName,
        resolvedSingerCity,
        data.eventType,
        data.eventDate,
        data.startTime,
        data.duration,
        data.venueName,
        data.city,
        data.venueAddress,
        data.expectedAudience,
        data.budgetRange,
        data.requiredLanguage,
        data.specialRequirements,
        data.contactDetails,
        JSON.stringify(initialLog),
      ]
    );

    const [rows] = await pool.query(
      'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1',
      [result.insertId]
    );
    const created = rows[0];
    if (singerUserId) {
      await createNotification(pool, {
        recipientUserId: singerUserId,
        type: 'hiring_request',
        title: 'New Hiring Enquiry',
        message: `New ${data.eventType} enquiry (${reference}) for ${data.eventDate} in ${data.city}.`,
        link: '/singer/enquiries',
        dedupeKey: `hr_new_${created.id}`,
      }).catch(() => {});
    }
    return toHiringRequestDto(created);
  }

  async function listMyRequests(userId) {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      'SELECT * FROM hiring_requests WHERE user_id = ? ORDER BY created_at DESC, id DESC',
      [userId]
    );
    return rows.map(toHiringRequestDto);
  }

  async function listSingerEnquiries(singerUserId) {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      `SELECT * FROM hiring_requests
       WHERE singer_user_id = ? OR singer_key = ?
       ORDER BY created_at DESC, id DESC`,
      [singerUserId, String(singerUserId)]
    );
    return rows.map(toHiringRequestDto);
  }

  async function getRequestByIdForActor(requestId, actor) {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1',
      [requestId]
    );
    if (rows.length === 0) {
      throw new AppError('Hiring request not found.', 404);
    }

    const row = rows[0];
    if (actor.role === 'admin') {
      return toHiringRequestDto(row);
    }
    if (actor.role === 'user' && Number(row.user_id) === Number(actor.id)) {
      return toHiringRequestDto(row);
    }
    if (
      actor.role === 'singer' &&
      actor.status === 'Approved' &&
      isSingerOwner(row, actor.id)
    ) {
      return toHiringRequestDto(row);
    }

    throw new AppError('You do not have permission to view this hiring request.', 403);
  }

  async function cancelByUser(requestId, userId, reason) {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1',
      [requestId]
    );
    if (rows.length === 0) {
      throw new AppError('Hiring request not found.', 404);
    }

    const row = rows[0];
    if (Number(row.user_id) !== Number(userId)) {
      throw new AppError('You do not have permission to cancel this request.', 403);
    }
    if (!['Pending', 'Accepted'].includes(row.status)) {
      throw new AppError(
        `Requests with status "${row.status}" cannot be cancelled.`,
        400
      );
    }

    const nextLog = [
      ...parseAuditLog(row.audit_log),
      {
        action: 'Cancelled by user',
        reason,
        at: new Date().toISOString().slice(0, 10),
      },
    ];

    await pool.query(
      `UPDATE hiring_requests
       SET status = 'Cancelled', cancellation_reason = ?, audit_log = ?
       WHERE id = ? AND user_id = ?`,
      [reason, JSON.stringify(nextLog), requestId, userId]
    );

    const [updatedRows] = await pool.query(
      'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1',
      [requestId]
    );
    if (row.singer_user_id) {
      await createNotification(pool, {
        recipientUserId: row.singer_user_id,
        type: 'booking_cancelled',
        title: 'Booking Cancelled',
        message: `Request ${row.reference} for ${formatDateOnly(row.event_date)} was cancelled by the client.`,
        link: '/singer/enquiries',
        dedupeKey: `hr_cancel_${row.id}`,
      }).catch(() => {});
    }
    return toHiringRequestDto(updatedRows[0]);
  }

  async function updateBySinger(requestId, singerUserId, updates) {
    const pool = dbPoolGetter();
    const hasTx = typeof pool.getConnection === 'function';
    const conn = hasTx ? await pool.getConnection() : pool;

    try {
      if (hasTx) await conn.beginTransaction();

      const [rows] = await conn.query(
        hasTx
          ? 'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1 FOR UPDATE'
          : 'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1',
        [requestId]
      );
      if (rows.length === 0) {
        throw new AppError('Hiring request not found.', 404);
      }

      const row = rows[0];
      if (!isSingerOwner(row, singerUserId)) {
        throw new AppError(
          'You do not have permission to modify this enquiry.',
          403
        );
      }

      let nextStatus = row.status;
      let nextRejection = row.rejection_reason;
      const nextLog = [...parseAuditLog(row.audit_log)];

      if (updates.status) {
        if (row.status !== 'Pending') {
          throw new AppError(
            `Only Pending enquiries can be ${updates.status.toLowerCase()}.`,
            400
          );
        }

        if (updates.status === 'Accepted') {
          const eventDateStr = formatDateOnly(row.event_date);
          try {
            const [blocked] = await conn.query(
              `SELECT id FROM singer_availability
               WHERE singer_user_id = ? AND event_date = ? AND status = 'Blocked'
               LIMIT 1`,
              [singerUserId, eventDateStr]
            );
            if (blocked.length > 0) {
              throw new AppError(
                `Date ${eventDateStr} is blocked on your availability calendar.`,
                409
              );
            }

            const [conflicts] = await conn.query(
              `SELECT id, reference FROM hiring_requests
               WHERE (singer_user_id = ? OR singer_key = ?)
                 AND event_date = ?
                 AND status = 'Accepted'
                 AND id <> ?
               LIMIT 1`,
              [singerUserId, String(singerUserId), eventDateStr, requestId]
            );
            if (conflicts.length > 0) {
              throw new AppError(
                `Double-booking conflict: you already have a confirmed booking (${conflicts[0].reference}) on ${eventDateStr}.`,
                409
              );
            }
          } catch (err) {
            if (err instanceof AppError) throw err;
          }
        }

        nextStatus = updates.status;
        if (updates.status === 'Rejected') {
          nextRejection = updates.rejectionReason;
        }
        nextLog.push({
          action: `Singer marked as ${updates.status}`,
          reason: updates.rejectionReason || 'Accepted by singer',
          at: new Date().toISOString().slice(0, 10),
        });
      }

      const nextNote =
        updates.singerNote !== undefined ? updates.singerNote : row.singer_note;

      await conn.query(
        `UPDATE hiring_requests
         SET status = ?, rejection_reason = ?, singer_note = ?, audit_log = ?
         WHERE id = ?`,
        [
          nextStatus,
          nextRejection,
          nextNote,
          JSON.stringify(nextLog),
          requestId,
        ]
      );

      if (updates.status) {
        await createNotification(conn, {
          recipientUserId: row.user_id,
          type: updates.status === 'Accepted' ? 'booking_confirmed' : 'booking_rejected',
          title:
            updates.status === 'Accepted'
              ? 'Booking Confirmed!'
              : 'Booking Request Declined',
          message:
            updates.status === 'Accepted'
              ? `${row.singer_name} accepted your request ${row.reference} for ${formatDateOnly(row.event_date)}.`
              : `${row.singer_name} declined request ${row.reference}: ${updates.rejectionReason}`,
          link: `/user/requests/${row.id}`,
          dedupeKey: `hr_${updates.status.toLowerCase()}_${row.id}`,
        }).catch(() => {});
      }

      if (hasTx) await conn.commit();

      const [updatedRows] = await conn.query(
        'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1',
        [requestId]
      );
      return toHiringRequestDto(updatedRows[0]);
    } catch (err) {
      if (hasTx) await conn.rollback();
      throw err;
    } finally {
      if (hasTx) conn.release();
    }
  }

  async function listAllForAdmin() {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      'SELECT * FROM hiring_requests ORDER BY created_at DESC, id DESC'
    );
    return rows.map(toHiringRequestDto);
  }

  async function updateStatusByAdmin(requestId, status, reason) {
    const pool = dbPoolGetter();
    const [rows] = await pool.query(
      'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1',
      [requestId]
    );
    if (rows.length === 0) {
      throw new AppError('Hiring request not found.', 404);
    }

    const row = rows[0];
    const nextLog = [
      ...parseAuditLog(row.audit_log),
      {
        action: `Status changed to ${status}`,
        reason,
        at: new Date().toISOString().slice(0, 10),
      },
    ];

    await pool.query(
      `UPDATE hiring_requests
       SET status = ?, admin_reason = ?, audit_log = ?
       WHERE id = ?`,
      [status, reason, JSON.stringify(nextLog), requestId]
    );

    const [updatedRows] = await pool.query(
      'SELECT * FROM hiring_requests WHERE id = ? LIMIT 1',
      [requestId]
    );
    return toHiringRequestDto(updatedRows[0]);
  }

  return {
    createRequest,
    listMyRequests,
    listSingerEnquiries,
    getRequestByIdForActor,
    cancelByUser,
    updateBySinger,
    listAllForAdmin,
    updateStatusByAdmin,
  };
}
