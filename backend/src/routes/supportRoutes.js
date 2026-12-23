import crypto from 'node:crypto';
import { Router } from 'express';
import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { createFirebaseAuthMiddleware } from '../middleware/firebaseAuth.js';
import { createFirebaseSupportAdminService } from '../services/firebaseSupportAdminService.js';
import { COLLECTIONS } from '../services/firestoreService.js';
import { AppError } from '../utils/errors.js';

export function createSupportRouter(dbGetter = getFirestoreDb) {
  const router = Router();
  const supportSvc = createFirebaseSupportAdminService({ dbGetter });
  const { authenticateFirebase, requireActiveAccount, authorizeRoles } =
    createFirebaseAuthMiddleware();

  router.use(authenticateFirebase, requireActiveAccount);

  // User or Singer creates a support ticket
  router.post('/', authorizeRoles('user', 'singer'), async (req, res, next) => {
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

      const db = dbGetter();
      const ref = db.collection(COLLECTIONS.SUPPORT_TICKETS).doc();
      const now = new Date().toISOString();
      const ticket = {
        id: ref.id,
        reference: `TKT-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`,
        userUid: req.auth.uid,
        userRole: req.auth.role,
        category,
        subject,
        priority,
        status: 'Open',
        assignedAdminUid: null,
        createdAt: now,
        updatedAt: now,
      };
      await ref.set(ticket);
      await ref.collection('messages').doc().set({
        ticketId: ref.id,
        senderUid: req.auth.uid,
        senderRole: req.auth.role,
        message,
        createdAt: now,
      });
      return res.status(201).json({ ok: true, ticket });
    } catch (err) {
      return next(err);
    }
  });

  // List own tickets
  router.get('/my', authorizeRoles('user', 'singer'), async (req, res, next) => {
    try {
      const db = dbGetter();
      const snap = await db
        .collection(COLLECTIONS.SUPPORT_TICKETS)
        .where('userUid', '==', req.auth.uid)
        .get();
      const tickets = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      return res.status(200).json({ ok: true, tickets });
    } catch (err) {
      return next(err);
    }
  });

  // Admin: list all support tickets
  router.get('/admin/all', authorizeRoles('admin'), async (_req, res, next) => {
    try {
      const db = dbGetter();
      const [tSnap, uSnap] = await Promise.all([
        db.collection(COLLECTIONS.SUPPORT_TICKETS).get(),
        db.collection(COLLECTIONS.USERS).get(),
      ]);
      const usersById = new Map(uSnap.docs.map((d) => [d.id, d.data()]));
      const tickets = tSnap.docs
        .map((d) => {
          const t = d.data();
          const u = usersById.get(t.userUid) || {};
          return {
            id: d.id,
            ...t,
            user_name: u.name || '',
            user_email: u.email || '',
          };
        })
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      return res.status(200).json({ ok: true, tickets });
    } catch (err) {
      return next(err);
    }
  });

  // Admin: update ticket status
  router.patch('/admin/:id', authorizeRoles('admin'), async (req, res, next) => {
    try {
      const id = String(req.params.id || '').trim();
      const status = String(req.body?.status || '').trim();
      if (!['Open', 'In Progress', 'Resolved', 'Closed'].includes(status)) {
        return next(new AppError('Invalid ticket status.', 400));
      }
      const db = dbGetter();
      const ref = db.collection(COLLECTIONS.SUPPORT_TICKETS).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return next(new AppError('Support ticket not found.', 404));
      const patch = { status, assignedAdminUid: req.auth.uid, updatedAt: new Date().toISOString() };
      await ref.update(patch);
      return res.status(200).json({ ok: true, ticket: { id: snap.id, ...snap.data(), ...patch } });
    } catch (err) {
      return next(err);
    }
  });

  // Ticket detail (owner or admin)
  router.get('/:id', async (req, res, next) => {
    try {
      const id = String(req.params.id || '').trim();
      const db = dbGetter();
      const ref = db.collection(COLLECTIONS.SUPPORT_TICKETS).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return next(new AppError('Support ticket not found.', 404));
      const ticket = { id: snap.id, ...snap.data() };
      if (req.auth.role !== 'admin' && ticket.userUid !== req.auth.uid) {
        return next(new AppError('You do not have permission to view this ticket.', 403));
      }
      const [msgSnap, uSnap] = await Promise.all([
        ref.collection('messages').get(),
        db.collection(COLLECTIONS.USERS).get(),
      ]);
      const usersById = new Map(uSnap.docs.map((d) => [d.id, d.data()]));
      const messages = msgSnap.docs
        .map((d) => {
          const m = d.data();
          return { id: d.id, ...m, sender_name: usersById.get(m.senderUid)?.name || '' };
        })
        .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
      return res.status(200).json({ ok: true, ticket, messages });
    } catch (err) {
      return next(err);
    }
  });

  // Reply to ticket
  router.post('/:id/messages', async (req, res, next) => {
    try {
      const msg = await supportSvc.addSupportMessage({
        ticketId: req.params.id,
        senderUid: req.auth.uid,
        senderRole: req.auth.role,
        message: req.body?.message,
      });
      return res.status(201).json({ ok: true, message: msg });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
