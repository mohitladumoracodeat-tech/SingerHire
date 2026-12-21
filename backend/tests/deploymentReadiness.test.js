import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPoolOptions } from '../src/config/db.js';
import { getSessionCookieOptions } from '../src/utils/cookies.js';
import { sendResetOtpEmail } from '../src/utils/mailer.js';

test('DB SSL config: preserves local MySQL when false, enforces TLSv1.2 when true', () => {
  const localOpts = buildPoolOptions({
    host: '127.0.0.1',
    port: 3306,
    database: 'singerhire',
    user: 'root',
    password: '',
    ssl: false,
  });
  assert.equal('ssl' in localOpts, false);

  const cloudOpts = buildPoolOptions({
    host: 'gateway01.tidbcloud.com',
    port: 4000,
    database: 'singerhire',
    user: 'cloud_user',
    password: 'secret',
    ssl: true,
  });
  assert.deepEqual(cloudOpts.ssl, {
    rejectUnauthorized: true,
    minVersion: 'TLSv1.2',
  });
});

test('Cookie options: SameSite=Lax by default; SameSite=None + Secure=true in prod when configured', () => {
  const prevEnv = process.env.NODE_ENV;
  const prevSameSite = process.env.COOKIE_SAME_SITE;
  try {
    process.env.NODE_ENV = 'development';
    delete process.env.COOKIE_SAME_SITE;
    const devOpts = getSessionCookieOptions(true);
    assert.equal(devOpts.httpOnly, true);
    assert.equal(devOpts.sameSite, 'lax');
    assert.equal(devOpts.secure, false);

    process.env.NODE_ENV = 'production';
    process.env.COOKIE_SAME_SITE = 'none';
    const prodCrossOpts = getSessionCookieOptions(true);
    assert.equal(prodCrossOpts.httpOnly, true);
    assert.equal(prodCrossOpts.sameSite, 'none');
    assert.equal(prodCrossOpts.secure, true);
  } finally {
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
    if (prevSameSite === undefined) delete process.env.COOKIE_SAME_SITE;
    else process.env.COOKIE_SAME_SITE = prevSameSite;
  }
});

test('Brevo Email API: success, 401, 429, 500, network failure & no secret/OTP leakage', async () => {
  const origFetch = globalThis.fetch;
  const prevProvider = process.env.EMAIL_PROVIDER;
  const prevKey = process.env.BREVO_API_KEY;
  const prevFrom = process.env.MAIL_FROM;
  const prevName = process.env.MAIL_FROM_NAME;

  const FAKE_KEY = 'xkeysib-fake-secret-test-key-000';
  const FAKE_OTP = '948271';

  process.env.EMAIL_PROVIDER = 'brevo';
  process.env.BREVO_API_KEY = FAKE_KEY;
  process.env.MAIL_FROM = 'no-reply@singerhire.com';
  process.env.MAIL_FROM_NAME = 'SingerHire';

  try {
    // 1. Success (201)
    let capturedUrl = '';
    let capturedHeaders = {};
    let capturedBody = null;
    globalThis.fetch = async (url, init) => {
      capturedUrl = url;
      capturedHeaders = init.headers;
      capturedBody = JSON.parse(init.body);
      return {
        ok: true,
        status: 201,
        json: async () => ({ messageId: '<msg-123@brevo>' }),
      };
    };
    const okRes = await sendResetOtpEmail({ to: 'qa@example.com', otp: FAKE_OTP });
    assert.equal(capturedUrl, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(capturedHeaders['api-key'], FAKE_KEY);
    assert.equal(capturedBody.sender.email, 'no-reply@singerhire.com');
    assert.equal(okRes.messageId, '<msg-123@brevo>');

    // 2. HTTP 401 (Invalid API key)
    globalThis.fetch = async () => ({ ok: false, status: 401 });
    await assert.rejects(
      () => sendResetOtpEmail({ to: 'qa@example.com', otp: FAKE_OTP }),
      (err) => {
        assert.equal(err.statusCode, 502);
        assert.equal(err.message.includes(FAKE_KEY), false);
        assert.equal(err.message.includes(FAKE_OTP), false);
        return true;
      }
    );

    // 3. HTTP 429 (Rate limit)
    globalThis.fetch = async () => ({ ok: false, status: 429 });
    await assert.rejects(
      () => sendResetOtpEmail({ to: 'qa@example.com', otp: FAKE_OTP }),
      (err) => {
        assert.equal(err.statusCode, 503);
        assert.equal(err.message.includes(FAKE_KEY), false);
        assert.equal(err.message.includes(FAKE_OTP), false);
        return true;
      }
    );

    // 4. HTTP 500 (Server error)
    globalThis.fetch = async () => ({ ok: false, status: 500 });
    await assert.rejects(
      () => sendResetOtpEmail({ to: 'qa@example.com', otp: FAKE_OTP }),
      (err) => {
        assert.equal(err.statusCode, 502);
        assert.equal(err.message.includes(FAKE_KEY), false);
        assert.equal(err.message.includes(FAKE_OTP), false);
        return true;
      }
    );

    // 5. Network failure / timeout
    globalThis.fetch = async () => {
      throw new Error(`connect timeout using ${FAKE_KEY}`);
    };
    await assert.rejects(
      () => sendResetOtpEmail({ to: 'qa@example.com', otp: FAKE_OTP }),
      (err) => {
        assert.equal(err.statusCode, 502);
        assert.equal(err.message.includes(FAKE_KEY), false);
        assert.equal(err.message.includes(FAKE_OTP), false);
        return true;
      }
    );
  } finally {
    globalThis.fetch = origFetch;
    if (prevProvider === undefined) delete process.env.EMAIL_PROVIDER;
    else process.env.EMAIL_PROVIDER = prevProvider;
    if (prevKey === undefined) delete process.env.BREVO_API_KEY;
    else process.env.BREVO_API_KEY = prevKey;
    if (prevFrom === undefined) delete process.env.MAIL_FROM;
    else process.env.MAIL_FROM = prevFrom;
    if (prevName === undefined) delete process.env.MAIL_FROM_NAME;
    else process.env.MAIL_FROM_NAME = prevName;
  }
});
