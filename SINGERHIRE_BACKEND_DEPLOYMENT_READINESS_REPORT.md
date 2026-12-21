# SINGERHIRE — BACKEND DEPLOYMENT READINESS REPORT

**Date:** 2026-12-21  
**Project Root:** `D:\MOHIT\SingerHire`  
**Status:** Minimal backend readiness updates completed & tested — **no deployment, no git push, no DB migration performed**.

---

## 1. Files Changed

1. `backend/src/config/env.js` — Added `db.ssl` (`DB_SSL`), `cookieSameSite` (`COOKIE_SAME_SITE`), and `email` (`EMAIL_PROVIDER`, `BREVO_API_KEY`, `MAIL_FROM`, `MAIL_FROM_NAME`).
2. `backend/src/config/db.js` — Exported `buildPoolOptions(db)`; applies `ssl: { rejectUnauthorized: true, minVersion: 'TLSv1.2' }` only when `DB_SSL=true`.
3. `backend/src/utils/cookies.js` — Uses `COOKIE_SAME_SITE` (`lax` default; `none` in production when configured, automatically enforcing `secure: true` and `httpOnly: true`).
4. `backend/src/utils/mailer.js` — Added Brevo Transactional Email API (`https://api.brevo.com/v3/smtp/email`) via Node's native `fetch` when `EMAIL_PROVIDER=brevo`, preserving existing Nodemailer SMTP support for local dev.
5. `backend/.env.example` — Added placeholder variables only (user's existing `.env` untouched).
6. `backend/tests/deploymentReadiness.test.js` — Added unit tests for DB SSL config, cookie SameSite/Secure behavior, and Brevo API success/error/no-leakage paths.

---

## 2. Database SSL Implementation (`PASS`)

- When `DB_SSL=false` (default), `ssl` is omitted so local MySQL behavior is completely unchanged.
- When `DB_SSL=true` (for TiDB Cloud Starter), `mysql2` pool uses `{ rejectUnauthorized: true, minVersion: 'TLSv1.2' }`.
- No credentials or certificates are hardcoded.

---

## 3. Cookie & CORS Findings (`PASS`)

- **Finding:** `onrender.com` is on the Public Suffix List, so separate `https://<frontend>.onrender.com` and `https://<backend>.onrender.com` services are treated as **cross-site** by modern browsers.
- **Decision:** Added optional `COOKIE_SAME_SITE` env var (defaults to `lax` for local dev / same-site custom domains). Set `COOKIE_SAME_SITE=none` on Render production so `httpOnly: true, sameSite: 'none', secure: true` is sent safely with exact `CORS_ORIGIN` and `credentials: true`.
- CSRF protection (`X-Requested-With: SingerHire` + exact `Origin` allowlist) remains unchanged.

---

## 4. Brevo Transactional Email API (`PASS`)

- Endpoint: `https://api.brevo.com/v3/smtp/email` (HTTPS port `443`, never blocked by Render Free).
- Provider selection: `EMAIL_PROVIDER=brevo` uses Brevo; `EMAIL_PROVIDER=smtp` (default) keeps existing local Nodemailer SMTP intact.
- Security: 10-second `AbortController` timeout; safe `AppError` responses for `401/403` (`502`), `429` (`503`), `5xx` (`502`), and network failures (`502`). Never logs or exposes `BREVO_API_KEY`, `otp`, or raw provider payloads.
- Existing `authService.js` OTP generation, hashing, 5-min expiry, 5-attempt limit, 60s cooldown, and failed-delivery OTP cleanup remain unchanged.

---

## 5. Environment Variables Required on Render

```env
NODE_ENV=production
NODE_VERSION=20
CORS_ORIGIN=https://<your-frontend>.onrender.com
COOKIE_SAME_SITE=none
DB_HOST=<tidb-cloud-host>
DB_PORT=4000
DB_NAME=singerhire
DB_USER=<tidb-cloud-user>
DB_PASSWORD=<tidb-cloud-password>
DB_SSL=true
JWT_SECRET=<32+-char-random-secret>
JWT_EXPIRES_IN=7d
BCRYPT_ROUNDS=12
ALLOW_DEMO_PAYMENTS=false
EMAIL_PROVIDER=brevo
BREVO_API_KEY=<your-brevo-api-key>
MAIL_FROM=<verified-sender-email>
MAIL_FROM_NAME=SingerHire
```

---

## 6. Verification & Test Results

- **Backend Test Suite (`npm test`):** **25 / 25 PASS** (`0` failed), including all 3 new deployment-readiness test groups (`DB SSL`, `Cookie SameSite/Secure`, `Brevo Email API success / 401 / 429 / 500 / timeout / no leakage`).
- **Local MySQL Health Check (`GET http://localhost:5000/api/v1/health`):** `{"ok":true,"service":"singerhire-backend","database":"connected"}`.
- **Frontend files touched:** None (so frontend lint/build unchanged).

---

## 7. Remaining Manual Setup Steps

1. Create a free **TiDB Cloud Starter** cluster (`utf8mb4` / `utf8mb4_unicode_ci`).
2. Create a free **Brevo** account, verify sender email (`MAIL_FROM`), and generate a transactional API key (`BREVO_API_KEY`).
3. Create the **Render Web Service** (Root Directory: `backend`, Build: `npm install`, Start: `npm start`, Health Check: `/api/v1/health`) with the env vars above.
4. Run `npm run migrate` (and `npm run create-admin` or import your local dump) against TiDB Cloud.
5. Update frontend `VITE_API_URL` on Render to `https://<your-backend>.onrender.com/api/v1` and redeploy.

## 8. Blockers

- **None in code.** Waiting for your approval and external TiDB Cloud / Brevo / Render setup.
