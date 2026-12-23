import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { getPool } from './config/db.js';
import { getConfig } from './config/env.js';
import { getFirestoreDb } from './config/firebaseAdmin.js';
import { COLLECTIONS } from './services/firestoreService.js';
import { createCsrfMiddleware } from './middleware/csrf.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createAdminRouter } from './routes/adminRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createHiringRequestRouter } from './routes/hiringRequestRoutes.js';
import { createNotificationRouter } from './routes/notificationRoutes.js';
import { createPaymentRouter } from './routes/paymentRoutes.js';
import { createReviewRouter } from './routes/reviewRoutes.js';
import {
  createPublicSingersRouter,
  createSingerPanelRouter,
} from './routes/singerRoutes.js';
import { createSupportRouter } from './routes/supportRoutes.js';
import { createUserRouter } from './routes/userRoutes.js';

export function createApp(options = {}) {
  const dbPoolGetter = options.dbPoolGetter || getPool;
  const firestoreGetter = options.firestoreGetter || getFirestoreDb;
  const { corsOrigin } = getConfig();

  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );
  app.use(express.json({ limit: '15mb' }));
  app.use(createCsrfMiddleware(corsOrigin));

  app.get('/api/v1/health', async (_req, res) => {
    let dbOk = false;
    try {
      const db = firestoreGetter();
      await db.listCollections();
      dbOk = true;
    } catch {
      dbOk = false;
    }
    const status = dbOk ? 200 : 503;
    return res.status(status).json({
      ok: dbOk,
      service: 'singerhire-backend',
      database: dbOk ? 'connected' : 'disconnected',
    });
  });
  
  app.use('/api/v1/auth', createAuthRouter(dbPoolGetter));
  app.use('/api/v1/hiring-requests', createHiringRequestRouter(dbPoolGetter));
  app.use('/api/v1/payments', createPaymentRouter(dbPoolGetter));
  app.use('/api/v1/singers', createPublicSingersRouter(dbPoolGetter));
  app.use('/api/v1/singer', createSingerPanelRouter(dbPoolGetter));
  app.use('/api/v1/reviews', createReviewRouter(firestoreGetter));
  app.use('/api/v1/user', createUserRouter(firestoreGetter));
  app.use('/api/v1/support', createSupportRouter(firestoreGetter));
  app.use('/api/v1/notifications', createNotificationRouter(firestoreGetter));
  app.use('/api/v1/admin', createAdminRouter(dbPoolGetter));

  app.get('/api/v1/public/cms', async (_req, res, next) => {
    try {
      const db = firestoreGetter();
      const snap = await db.collection(COLLECTIONS.PLATFORM_SETTINGS).doc('cms').get();
      let value = null;
      if (snap.exists) {
        const data = snap.data();
        value =
          typeof data?.settingValue === 'string'
            ? JSON.parse(data.settingValue)
            : data?.settingValue ?? null;
      }
      return res.status(200).json({ ok: true, cms: value });
    } catch (err) {
      return next(err);
    }
  });

  app.get('/api/v1/public/categories', async (_req, res, next) => {
    try {
      const db = firestoreGetter();
      const snap = await db
        .collection(COLLECTIONS.CATEGORIES)
        .where('active', '==', true)
        .get();
      const categories = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: data.legacyId ?? d.id,
            name: data.name || '',
            type: data.type || '',
          };
        })
        .sort((a, b) => {
          const t = String(a.type).localeCompare(String(b.type));
          return t !== 0 ? t : String(a.name).localeCompare(String(b.name));
        });
      return res.status(200).json({ ok: true, categories });
    } catch (err) {
      return next(err);
    }
  });

  if (typeof options.registerRoutes === 'function') {
    options.registerRoutes(app);
  }

  app.use((_req, res) => {
    res.status(404).json({ ok: false, error: 'Route not found.' });
  });

  app.use(errorHandler);
  return app;
}
