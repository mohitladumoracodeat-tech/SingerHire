import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { getConfig } from '../config/env.js';

export function signAuthToken(user, secretOverride, expiresInOverride) {
  const { jwt: jwtConfig } = getConfig();
  const secret = secretOverride || jwtConfig.secret;
  const expiresIn = expiresInOverride || jwtConfig.expiresIn;
  const jti = crypto.randomUUID();

  const token = jwt.sign(
    {
      sub: String(user.id),
      role: user.role,
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn,
      jwtid: jti,
    }
  );

  return { token, jti };
}

export function verifyAuthToken(token, secretOverride) {
  const { jwt: jwtConfig } = getConfig();
  const secret = secretOverride || jwtConfig.secret;
  return jwt.verify(token, secret, { algorithms: ['HS256'] });
}
