import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { checkDbHealth, getPool } from './config/db.js';
import { getConfig } from './config/env.js';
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
    const dbOk = await checkDbHealth(dbPoolGetter());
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
  app.use('/api/v1/reviews', createReviewRouter(dbPoolGetter));
  app.use('/api/v1/user', createUserRouter(dbPoolGetter));
  app.use('/api/v1/support', createSupportRouter(dbPoolGetter));
  app.use('/api/v1/notifications', createNotificationRouter(dbPoolGetter));
  app.use('/api/v1/admin', createAdminRouter(dbPoolGetter));

  app.get('/api/v1/public/cms', async (_req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        "SELECT setting_value FROM platform_settings WHERE setting_key = 'cms' LIMIT 1"
      );
      let value = null;
      if (rows.length > 0 && rows[0].setting_value) {
        value =
          typeof rows[0].setting_value === 'string'
            ? JSON.parse(rows[0].setting_value)
            : rows[0].setting_value;
      }
      return res.status(200).json({ ok: true, cms: value });
    } catch (err) {
      return next(err);
    }
  });

  app.get('/api/v1/public/categories', async (_req, res, next) => {
    try {
      const pool = dbPoolGetter();
      const [rows] = await pool.query(
        'SELECT id, name, type FROM categories WHERE active = 1 ORDER BY type ASC, name ASC'
      );
      return res.status(200).json({ ok: true, categories: rows });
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
