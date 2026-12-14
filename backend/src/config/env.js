import dotenv from 'dotenv';

dotenv.config();

const REQUIRED_VARS = ['DB_HOST', 'DB_NAME', 'DB_USER', 'JWT_SECRET'];

export function validateEnv() {
  const missing = REQUIRED_VARS.filter(
    (key) => !process.env[key] || String(process.env[key]).trim() === ''
  );
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }
  if (process.env.JWT_SECRET.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters long.');
  }
}

export function getConfig() {
  return {
    port: Number(process.env.PORT || 5000),
    nodeEnv: process.env.NODE_ENV || 'development',
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    db: {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      database: process.env.DB_NAME || 'singerhire',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD ?? '',
    },
    jwt: {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    },
    bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),
  };
}
