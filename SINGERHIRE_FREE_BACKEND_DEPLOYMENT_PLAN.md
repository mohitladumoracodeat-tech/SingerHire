# SINGERHIRE — FREE BACKEND DEPLOYMENT PLAN (RENDER)

**Date:** 2026-12-21  
**Project Root:** `D:\MOHIT\SingerHire`  
**Status:** Inspection complete — **no deployment, commits, or database changes made** (awaiting your approval).

---

## 1. Current Backend Readiness

| Check | Current Implementation | Status | Action Needed Before Deploy |
|---|---|---|---|
| **Package & Scripts** | `backend/package.json` (`"type": "module"`, `"start": "node src/server.js"`, `"migrate": "node src/db/migrate.js"`, `"create-admin": "node src/db/createAdmin.js"`) | `PASS` | None. No build step required. |
| **Port & Host Binding** | `server.js` uses `process.env.PORT \|\| 5000` via `getConfig()` and calls `app.listen(port, ...)`. | `PARTIAL` | Works on Render (`::`), but explicitly passing `'0.0.0.0'` (`app.listen(port, '0.0.0.0', ...)`) is recommended. |
| **Health Endpoint** | `GET /api/v1/health` returns `200 { ok: true, service: 'singerhire-backend', database: 'connected' }` or `503` if DB unreachable. | `PASS` | Set Render Health Check Path to `/api/v1/health`. |
| **CORS** | `cors({ origin: corsOrigin, credentials: true, allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'] })`, comma-separated `CORS_ORIGIN` env var. | `PASS` | Set `CORS_ORIGIN` to the exact deployed Render frontend URL (no trailing slash). |
| **CSRF Protection** | Enforces `Origin` allowlist + `X-Requested-With: SingerHire` on state-changing cookie requests. | `PASS` | Works seamlessly with `apiClient.js`. |
| **Cookies (CRITICAL)** | `cookies.js` sets `httpOnly: true`, `secure: isProd`, **`sameSite: 'lax'`**. | `NEEDS UPDATE` | Because `*.onrender.com` is on the Public Suffix List, `frontend.onrender.com` and `backend.onrender.com` are **cross-site**. Modern browsers will block `sameSite: 'lax'` cookies on cross-site `fetch`. Switch to `sameSite: 'none'` (with `secure: true`) in production when hosting on separate Render subdomains. |
| **File Uploads & Storage** | No local disk uploads. `ImageUploadField.jsx` converts images to Base64 data URLs stored in MySQL. | `PASS` | No Render Persistent Disk needed. (Keep in mind `express.json({ limit: '1mb' })`.) |
| **Security Headers** | `helmet()` enabled; `bcrypt` native build allowed via `"allowScripts": { "bcrypt": true }`. | `PASS` | Ready. |

---

## 2. Current MySQL Hosting Status

- **Host Type:** **Local MySQL** (`127.0.0.1:3306`, local database `singerhire`).
- **Remote Reachability:** A Render Web Service **cannot** connect to `127.0.0.1:3306` on your local PC. A remotely hosted free MySQL-compatible database is required.
- **Schema & SQL Compatibility:**
  - **17** InnoDB tables with standard foreign keys, unique constraints, and indexes.
  - **0** triggers or stored procedures.
  - **Connection Pool:** `mysql2/promise` (`connectionLimit: 10`).
  - **SSL Gap (`db.js`):** Currently does **not** pass an `ssl` config object to `mysql.createPool(...)`. Cloud MySQL services require TLS/SSL (`ssl: { rejectUnauthorized: true, minVersion: 'TLSv1.2' }`). An optional `DB_SSL=true` flag should be added before connecting to a remote DB.

---

## 3. Recommended Free Database Option

- **TiDB Cloud Starter (Recommended Free Option)**
  - **Cost:** Free tier (no credit card required for Starter).
  - **Compatibility:** MySQL 8 protocol compatible — works with `mysql2/promise`, `schema.sql`, all 17 InnoDB tables, foreign keys, `JSON` columns, and indexes.
  - **Requirement:** Requires TLS/SSL (`port 4000`, `DB_SSL=true`).
  - **Alternative:** Aiven for MySQL (free tier, also requires SSL).

---

## 4. Exact Render Web Service Configuration

| Setting | Value |
|---|---|
| **Service Type** | Web Service |
| **Repository & Branch** | Your SingerHire GitHub repo, `main` branch |
| **Root Directory** | `backend` |
| **Runtime** | Node |
| **Node Version** | `20` or `22` (via `NODE_VERSION` env var) |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Health Check Path** | `/api/v1/health` |
| **Instance Type** | Free |

---

## 5. Environment Variable Checklist (No Secret Values)

Set these in the **Render Dashboard → Environment**:

- `NODE_ENV` = `production`
- `NODE_VERSION` = `20`
- `PORT` = *(Render sets this automatically; backend reads `process.env.PORT`)*
- `CORS_ORIGIN` = `https://<your-frontend-service>.onrender.com`
- `DB_HOST` = `<remote-mysql-host>`
- `DB_PORT` = `4000` (for TiDB Cloud Starter) or `3306`
- `DB_NAME` = `singerhire`
- `DB_USER` = `<remote-mysql-user>`
- `DB_PASSWORD` = `<remote-mysql-password>`
- `DB_SSL` = `true` *(after adding `DB_SSL` support in `db.js`)*
- `JWT_SECRET` = `<strong-random-string-32+-chars>`
- `JWT_EXPIRES_IN` = `7d`
- `BCRYPT_ROUNDS` = `12`
- `ALLOW_DEMO_PAYMENTS` = `false` *(keeps demo QR simulation disabled in production)*
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` *(see Section 6 below)*

On the **Render Frontend** (only after backend is live and approved):
- `VITE_API_URL` = `https://<your-backend-service>.onrender.com/api/v1`

---

## 6. Gmail SMTP Compatibility Issue (IMPORTANT)

- **Issue:** Render's **Free Web Service** tier **blocks outbound SMTP ports 25, 465, and 587**.
- **Impact:** `mailer.js` uses `nodemailer` over SMTP (`port 587` or `465`). On Render Free Tier, Forgot Password OTP emails will time out and fail with `502`.
- **Options:**
  1. Switch `mailer.js` to an **HTTPS email API** (port `443`, never blocked) such as **Brevo HTTP API** or **Resend** (both have free tiers).
  2. Upgrade Render to a paid instance (not recommended if staying strictly free).

---

## 7. Risks & Free-Tier Limitations

- **Render Free Tier Cold Starts:** Service spins down after ~15 minutes of inactivity; the first request takes ~30–60 seconds to wake up.
- **In-Memory Rate Limiter:** `express-rate-limit` stores counters in memory, so counts reset on every redeploy or spin-down.
- **Cross-Site Cookie Requirement:** Must update `sameSite: 'none'` for `*.onrender.com` cross-subdomain cookies (or attach a custom domain like `app.yourdomain.com` + `api.yourdomain.com`).
- **Base64 Image Size:** Images stored in MySQL consume DB quota (keep uploads small).

---

## 8. Exact Deployment Steps (Once Approved)

1. **Create Free TiDB Cloud Starter cluster** and note host/port/user/password.
2. **Apply minimal backend readiness updates** (only after your approval):
   - Add `DB_SSL=true` TLS support in `backend/src/config/db.js`.
   - Update `getSessionCookieOptions` / `getLockoutCookieOptions` in `backend/src/utils/cookies.js` to use `sameSite: isProd ? 'none' : 'lax'`.
   - Explicitly bind `app.listen(port, '0.0.0.0', ...)` in `backend/src/server.js`.
   - *(Optional)* Add HTTPS email API fallback (Brevo/Resend) in `mailer.js` for Render Free Tier OTP delivery.
3. **Push approved changes** to GitHub.
4. **Create Render Web Service** using Section 4 settings and Section 5 env vars.
5. **Run database migration** against the remote DB (`npm run migrate`) and create the Admin account (`npm run create-admin`).
6. **Verify** `GET https://<backend>.onrender.com/api/v1/health` returns `200 { ok: true, database: 'connected' }`.
7. **Update frontend** `VITE_API_URL` on Render and trigger a frontend redeploy.
8. **Run live smoke test** (guest session, login, cookie persistence across refresh, `/singers`, `/admin/dashboard`).

---

*No changes have been applied to code, git, Render, or MySQL. Reply when you are ready to approve Step 2 (minimal backend readiness updates) and which email option you prefer.*
