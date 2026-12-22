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
  const nodeEnv = process.env.NODE_ENV || 'development';
  const rawCors = process.env.CORS_ORIGIN;
  const corsOrigins = rawCors
    ? rawCors
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : ['http://localhost:5173', 'http://localhost:4173'];

  if (nodeEnv === 'development' && !corsOrigins.includes('http://localhost:4173')) {
    corsOrigins.push('http://localhost:4173');
  }

  const rawSsl = String(process.env.DB_SSL ?? 'true').trim().toLowerCase();
  const sslEnabled = rawSsl !== 'false' && rawSsl !== '0';

  return {
    port: Number(process.env.PORT || 5000),
    nodeEnv,
    corsOrigin: corsOrigins,
    db: {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 4000),
      database: process.env.DB_NAME || 'singerhire',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD ?? '',
      ssl: sslEnabled,
      sslCaPath:
        String(process.env.DB_SSL_CA || '').trim() ||
        '/etc/secrets/isrgrootx1.pem',
    },
    cookieSameSite: ['lax', 'strict', 'none'].includes(
      String(process.env.COOKIE_SAME_SITE || '').trim().toLowerCase()
    )
      ? String(process.env.COOKIE_SAME_SITE).trim().toLowerCase()
      : 'lax',
    email: {
      provider: String(process.env.EMAIL_PROVIDER || 'smtp').trim().toLowerCase(),
      brevoApiKey: String(process.env.BREVO_API_KEY || '').trim(),
      mailFrom: String(
        process.env.MAIL_FROM || process.env.SMTP_FROM || process.env.SMTP_USER || ''
      ).trim(),
      mailFromName: String(process.env.MAIL_FROM_NAME || 'SingerHire').trim(),
    },
    jwt: {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    },
    bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),
    allowDemoPayments:
      nodeEnv !== 'production' || process.env.ALLOW_DEMO_PAYMENTS === 'true',
  };
}