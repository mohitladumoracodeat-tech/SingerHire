import { createApp } from './app.js';
import { checkDbHealth, closePool } from './config/db.js';
import { getConfig, validateEnv } from './config/env.js';

async function start() {
  validateEnv();
  const { port } = getConfig();

  const dbConnected = await checkDbHealth();
  if (!dbConnected) {
    console.warn(
      'Warning: MySQL database is not reachable yet. Health check will report disconnected until MySQL is running.'
    );
  }

  const app = createApp();
  const server = app.listen(port, () => {
    console.log(`SingerHire API listening on port ${port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
