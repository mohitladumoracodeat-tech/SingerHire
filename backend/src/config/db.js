import fs from 'fs';
import mysql from 'mysql2/promise';
import { getConfig } from './env.js';

let pool = null;

function buildSslConfig(db) {
  const caPath =
    db.sslCaPath ||
    process.env.DB_SSL_CA ||
    '/etc/secrets/isrgrootx1.pem';

  if (fs.existsSync(caPath)) {
    return {
      ca: fs.readFileSync(caPath, 'utf8'),
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
    };
  }

  return {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true,
  };
}

export function buildPoolOptions(db = getConfig().db) {
  const useSsl = Boolean(db?.ssl);
  return {
    host: db.host,
    port: Number(db.port) || 4000,
    database: db.database,
    user: db.user,
    password: db.password,
    ...(useSsl ? { ssl: buildSslConfig(db) } : {}),
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  };
}

export function getPool() {
  if (!pool) {
    const { db } = getConfig();
    pool = mysql.createPool(buildPoolOptions(db));
  }
  return pool;
}

export async function checkDbHealth(dbPool = getPool()) {
  try {
    const [rows] = await dbPool.query('SELECT 1 AS ok');
    return rows?.[0]?.ok === 1;
  } catch (err) {
    console.error('DB health check failed:', err?.code || err?.message || err);
    return false;
  }
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}