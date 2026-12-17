import crypto from 'node:crypto';
import { Router } from 'express';
import { getPool } from '../config/db.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { createNotification } from '../services/notificationService.js';
import { AppError } from '../utils/errors.js';

export function createSupportRouter(dbPoolGetter = getPool) {
  const router = Router();
  const { authenticateJwt, requireActiveAccount, authorizeRoles } =
    createAuthMiddleware(dbPoolGetter);

  router.use(authenticateJwt, requireActiveAccount);

  // User or Singer creates a support ticket
  router.post(
    '/',
    authorizeRoles('user', 'singer'),
    async (req, res, next) => {
      try {
        const subject = String(req.body?.subject || '').trim();
        const category = String(req.body?.category || 'General').trim();
        const priority = ['Low', 'Medium', 'High'].includes(req.body?.priority)
          ? req.body.priority
          : 'Medium';
        const message = String(req.body?.message || '').trim();

        if (!subject || !message) {
          return next(new AppError('Subject and message are required.', 400));
        }

        const pool = dbPoolGetter();
        const reference = `TKT-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;
        const [result] = await pool.query(
          `INSERT INTO support_tickets (reference, user_id, user_role, category, subject, priority, status)
           VALUES (?, ?, ?, ?, ?, ?, 'Open')`,
          [reference, req.auth.user.id, req.auth.user.role, category, subject, priority]
        );
        await pool.query(
          `INSERT INTO support_ticket_messages (ticket_id, sender_user_id, sender_role, message)
           VALUES (?, ?, ?, ?)`,
          [result.insertId, req.auth.user.id, req.auth.user.role, message]
        );

        const [rows] = await pool.query(
          'SELECT * FROM support_tickets WHERE id = ? LIMIT 1',
          [result.insertId]
        );
        return res.status(201).json({ ok: true, ticket: rows[0] });
      } catch (err) {
        return next(err);
      }
    }
  );

  // List own tickets
  router.get(
    '/my',
    authorizeRoles('user', 'singer'),
    async (req, res, next) => {
      try {
        const pool = dbPoolGetter();
        const [rows] = await pool.query(
          'SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC',
          [req.auth.user.id]
        );
        return res.status(200).json({ ok: true, tickets: rows });
      } catch (err) {
        return next(err);
      }
    }
  );

  // Admin: list all support tickets
  router.get(
    '/admin/all',
    authorizeRoles('admin'),
    async (_req, res, next) => {
      try {
        const pool = dbPoolGetter();
        const [rows] = await pool.query(
          `SELECT st.*, u.name AS user_name, u.email AS user_email
           FROM support_tickets st
           INNER JOIN users u ON u.id = st.user_id
           ORDER BY st.created_at DESC`
        );
        return res.status(200).json({ ok: true, tickets: rows });
      } catch (err) {
        return next(err);
      }
    }
  );

  // Admin: update ticket status / assignment
  router.patch(
    '/admin/:id',
    authorizeRoles('admin'),
    async (req, res, next) => {
      try {
        const id = Number(req.params.id);
        const status = String(req.body?.status || '').trim();
        if (!Number.isInteger(id) || id <= 0) {
          return next(new AppError('Invalid ticket ID.', 400));
        }
        if (!['Open', 'In Progress', 'Resolved', 'Closed'].includes(status)) {
          return next(new AppError('Invalid ticket status.', 400));
        }
        const pool = dbPoolGetter();
        const [upd] = await pool.query(
          'UPDATE support_tickets SET status = ?, assigned_admin_id = ? WHERE id = ?',
          [status, req.auth.user.id, id]
        );
        if (upd.affectedRows === 0) {
          return next(new AppError('Support ticket not found.', 404));
        }
        const [rows] = await pool.query(
          'SELECT * FROM support_tickets WHERE id = ? LIMIT 1',
          [id]
        );
        return res.status(200).json({ ok: true, ticket: rows[0] });
      } catch (err) {
        return next(err);
      }
    }
  );

  // Ticket detail (owner or admin)
  router.get('/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return next(new AppError('Invalid ticket ID.', 400));
      }
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        'SELECT * FROM support_tickets WHERE id = ? LIMIT 1',
        [id]
      );
      if (rows.length === 0) {
        return next(new AppError('Support ticket not found.', 404));
      }
      const ticket = rows[0];
      if (
        req.auth.user.role !== 'admin' &&
        Number(ticket.user_id) !== Number(req.auth.user.id)
      ) {
        return next(
          new AppError('You do not have permission to view this ticket.', 403)
        );
      }

      const [messages] = await pool.query(
        `SELECT m.*, u.name AS sender_name
         FROM support_ticket_messages m
         INNER JOIN users u ON u.id = m.sender_user_id
         WHERE m.ticket_id = ?
         ORDER BY m.created_at ASC, m.id ASC`,
        [id]
      );

      return res.status(200).json({ ok: true, ticket, messages });
    } catch (err) {
      return next(err);
    }
  });

  // Reply to ticket (owner or admin)
  router.post('/:id/messages', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const message = String(req.body?.message || '').trim();
      if (!Number.isInteger(id) || id <= 0) {
        return next(new AppError('Invalid ticket ID.', 400));
      }
      if (!message) {
        return next(new AppError('Reply message is required.', 400));
      }

      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        'SELECT * FROM support_tickets WHERE id = ? LIMIT 1',
        [id]
      );
      if (rows.length === 0) {
        return next(new AppError('Support ticket not found.', 404));
      }
      const ticket = rows[0];
      if (
        req.auth.user.role !== 'admin' &&
        Number(ticket.user_id) !== Number(req.auth.user.id)
      ) {
        return next(
          new AppError('You do not have permission to reply to this ticket.', 403)
        );
      }

      const [msgRes] = await pool.query(
        `INSERT INTO support_ticket_messages (ticket_id, sender_user_id, sender_role, message)
         VALUES (?, ?, ?, ?)`,
        [id, req.auth.user.id, req.auth.user.role, message]
      );

      if (
        req.auth.user.role === 'admin' &&
        Number(ticket.user_id) !== Number(req.auth.user.id)
      ) {
        await createNotification(pool, {
          recipientUserId: ticket.user_id,
          type: 'support_reply',
          title: 'Support Ticket Update',
          message: `Admin replied on ticket ${ticket.reference}: "${ticket.subject}"`,
          link:
            ticket.user_role === 'singer'
              ? '/singer/support'
              : `/user/support/${ticket.id}`,
          dedupeKey: `tkt_msg_${msgRes.insertId}`,
        }).catch(() => {});
      }

      return res.status(201).json({ ok: true, messageId: msgRes.insertId });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
