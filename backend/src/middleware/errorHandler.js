import { getConfig } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;
  const { nodeEnv } = getConfig();

  if (statusCode >= 500 && nodeEnv !== 'test') {
    console.error('Unhandled server error:', err.message);
  }

  const message =
    statusCode >= 500 && nodeEnv === 'production'
      ? 'Internal server error.'
      : err.message || 'Internal server error.';

  res.status(statusCode).json({
    ok: false,
    error: message,
    ...(err.details && typeof err.details === 'object' ? err.details : {}),
  });
}
