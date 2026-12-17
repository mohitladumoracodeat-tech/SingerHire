import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { checkDbHealth, getPool } from './config/db.js';
import { getConfig } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createHiringRequestRouter } from './routes/hiringRequestRoutes.js';

export function createApp(options = {}) {
  const dbPoolGetter = options.dbPoolGetter || getPool;
  const { corsOrigin } = getConfig();

  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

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

  if (typeof options.registerRoutes === 'function') {
    options.registerRoutes(app);
  }

  app.use((_req, res) => {
    res.status(404).json({ ok: false, error: 'Route not found.' });
  });

  app.use(errorHandler);
  return app;
}
