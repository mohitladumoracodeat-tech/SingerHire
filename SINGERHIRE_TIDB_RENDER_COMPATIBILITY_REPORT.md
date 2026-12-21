# SINGERHIRE — LOCAL MYSQL TO TIDB CLOUD & RENDER COMPATIBILITY REPORT

**Audit Date:** 2026-12-21  
**Project Root:** `D:\MOHIT\SingerHire`  
**Mode:** Read-only inspection (**no cloud DB created, no migration executed, no files modified**).

---

## Executive Recommendation

**YES — TiDB Cloud Starter (Free) can safely host the existing SingerHire database without major schema or query rewrites.**  
All 17 tables use standard InnoDB columns (`utf8mb4_unicode_ci`), with `0` triggers, `0` stored procedures, `0` functions, `0` events, and `0` MySQL-only `JSON_*` functions. Only **3 small backend config updates** are needed before deploying to Render Free + TiDB Cloud Starter:
1. Optional `DB_SSL=true` TLS config in `backend/src/config/db.js` (required by TiDB Cloud).
2. `sameSite: 'none'` (with `secure: true`) in `backend/src/utils/cookies.js` for cross-site `*.onrender.com` cookies.
3. HTTPS email API (Brevo / Resend) in `backend/src/utils/mailer.js` because Render Free Tier blocks SMTP ports `25/465/587`.

---

## 1. Local MySQL Compatibility Matrix

| Item | Local MySQL Finding | TiDB Cloud Starter Status | Notes |
|---|---|---|---|
| **Table Count & Engine** | `17` tables, all `InnoDB`, total size `~2.4 MB` (`2,408 KB`) | `COMPATIBLE` | Very lightweight; fits well within TiDB Cloud Starter free quota. |
| **Table Collation** | All 17 tables use `utf8mb4_unicode_ci` | `COMPATIBLE` | Fully supported by TiDB. |
| **Database Default Collation** | `utf8mb4_uca1400_ai_ci` (MariaDB/XAMPP default) | `NEEDS MODIFICATION` | Create the TiDB DB with `CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci` (do not copy `utf8mb4_uca1400_ai_ci` into import SQL). |
| **Triggers / Procedures / Functions / Events** | `0` triggers, `0` routines, `0` events | `COMPATIBLE` | None used. |
| **Primary Keys, Foreign Keys, Unique Keys, Indexes** | Standard `INT` PKs, `FOREIGN KEY` constraints, `UNIQUE` keys, composite indexes | `COMPATIBLE` | TiDB supports FKs and indexes. |
| **JSON Columns** | Stored as `LONGTEXT` (parsed in Node.js via `JSON.parse`) — no native `JSON` column types | `COMPATIBLE` | Zero `JSON_*` SQL function usage found. |
| **ENUM / TEXT / MEDIUMTEXT** | Standard `ENUM` statuses/roles; `user_settings.photo_url` is `MEDIUMTEXT` (`1552 KB` table size) | `COMPATIBLE` | Supported by TiDB. |
| **`AUTO_INCREMENT`** | Standard sequential IDs across 15 tables (`platform_settings`, `user_settings` have no AI) | `COMPATIBLE` | Note: TiDB allocates `AUTO_INCREMENT` IDs in batches, so IDs may not be strictly gapless (app does not rely on gapless IDs). |

### Local Table Summary (`singerhire`)

| Table | Rows (approx.) | Size (KB) | Next `AUTO_INCREMENT` |
|---|---|---|---|
| `categories` | 10 | 32.00 | 13 |
| `hiring_requests` | 18 | 112.00 | 33 |
| `notifications` | 34 | 48.00 | 102 |
| `password_reset_otps` | 5 | 64.00 | 19 |
| `payments` | 2 | 96.00 | 7 |
| `platform_settings` | 2 | 16.00 | — |
| `reviews` | 10 | 80.00 | 13 |
| `revoked_tokens` | 24 | 48.00 | 71 |
| `singer_availability` | 10 | 32.00 | 16 |
| `singer_portfolio` | 10 | 32.00 | 18 |
| `singer_profiles` | 12 | 48.00 | 81 |
| `singer_services` | 11 | 32.00 | 18 |
| `support_tickets` | 10 | 48.00 | 24 |
| `support_ticket_messages` | 10 | 48.00 | 29 |
| `users` | 26 | 96.00 | 186 |
| `user_favourites` | 22 | 32.00 | 36 |
| `user_settings` | 1 | 1552.00 | — |

---

## 2. Backend & SQL Compatibility Matrix

| Component / Pattern | Finding | Status | Notes |
|---|---|---|---|
| **`mysql2/promise` Pool** | `connectionLimit: 10`, `waitForConnections: true` | `COMPATIBLE` | Works directly with TiDB Cloud Starter. |
| **SSL / TLS Config (`db.js`)** | No `ssl` option passed to `mysql.createPool(...)` | `NEEDS MODIFICATION` | Add optional `DB_SSL=true` → `ssl: { rejectUnauthorized: true, minVersion: 'TLSv1.2' }`. |
| **Transactions (`beginTransaction`)** | Used in `authService.js`, `hiringRequestService.js`, `paymentService.js` | `COMPATIBLE` | Supported by TiDB. |
| **`SELECT ... FOR UPDATE`** | Used in `authService.js`, `hiringRequestService.js`, `paymentService.js` | `COMPATIBLE` | Supported in TiDB pessimistic transaction mode (default). |
| **`ON DUPLICATE KEY UPDATE`** | Used in `adminRoutes.js`, `singerRoutes.js`, `userRoutes.js`, `adminService.js` | `COMPATIBLE` | Supported by TiDB. |
| **`NOW()` / `DATE_SUB(NOW(), ...)`** | Used in OTP cooldown, token cleanup, moderation, and payment timestamps | `COMPATIBLE` | Supported by TiDB (ensure UTC consistency). |
| **Unsupported MySQL Features** | `FULLTEXT`, `GROUP_CONCAT`, `GET_LOCK`, `MATCH()`, triggers, routines | `COMPATIBLE` | **0** occurrences found in `backend/src`. |
| **Cross-Site Cookies (`cookies.js`)** | `sameSite: 'lax'`, `secure: isProd` | `NEEDS MODIFICATION` | Use `sameSite: isProd ? 'none' : 'lax'` for separate `*.onrender.com` domains. |
| **Email OTP (`mailer.js`)** | Nodemailer SMTP over port `587/465` | `INCOMPATIBLE` (on Render Free) | Render Free blocks outbound SMTP ports `25/465/587`. Switch to HTTPS API (Brevo/Resend). |
| **TiDB Cloud Live Connection** | No cloud cluster created yet | `NOT TESTED` | Pending your approval. |

---

## 3. Backup Preparation (`mysqldump`)

- **`mysqldump` Availability:** Found at **`C:\xampp\mysql\bin\mysqldump.exe`** (not in global `PATH`).
- **Safe Backup Command (do NOT commit the dump file or expose passwords):**
  ```powershell
  & "C:\xampp\mysql\bin\mysqldump.exe" -h 127.0.0.1 -P 3306 -u root --single-transaction --routines --triggers --skip-set-charset --default-character-set=utf8mb4 singerhire > "D:\MOHIT\SingerHire\singerhire_backup.sql"
  ```
  *(If your local MySQL root account uses a password, append `-p` and enter it interactively when prompted.)*

---

## 4. Deployment Preparation Checklist

- **TiDB Cloud Starter Env Vars (on Render):** `DB_HOST`, `DB_PORT=4000`, `DB_NAME=singerhire`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=true`.
- **Render Web Service Env Vars:** `NODE_ENV=production`, `NODE_VERSION=20`, `CORS_ORIGIN=https://<frontend>.onrender.com`, `JWT_SECRET=<32+ chars>`, `JWT_EXPIRES_IN=7d`, `BCRYPT_ROUNDS=12`, `ALLOW_DEMO_PAYMENTS=false`.
- **Email OTP:** Configure HTTPS email API key (`BREVO_API_KEY` or `RESEND_API_KEY`) instead of SMTP port `587/465`.
- **Frontend (only after backend `/api/v1/health` returns `200`):** Set `VITE_API_URL=https://<backend>.onrender.com/api/v1` and redeploy frontend.

---

*No cloud database, migration, deployment, or code changes were made.*
