# SINGERHIRE — TIDB CLOUD MIGRATION REPORT

**Migration Date (UTC):** `2026-12-21`  
**Target Engine:** `8.0.11-TiDB-v8.5.3-serverless` (TiDB Cloud Starter, Free)  
**Database Name:** `singerhire` (`CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)  
**Overall Status:** **`PASS` — Complete migration & read-only backend verification succeeded**

---

## 1. Summary Checklist

| # | Phase / Check | Status | Evidence |
|---|---|---|---|
| 1 | Backup verification | `PASS` | `D:\MOHIT\SingerHire_Backups\2026-12-21T07-24-37\singerhire_full_backup.sql` (`1,097,411` bytes, `17` `CREATE TABLE`, `17` tables with data, `-- Dump completed` marker present) |
| 2 | TiDB cluster & `singerhire` DB setup | `PASS` | Created `singerhire` with `utf8mb4` / `utf8mb4_unicode_ci`; verified empty before import |
| 3 | Cloud TLS connection verification | `PASS` | Connected via `mysql2/promise` with `ssl: { ca: isrgrootx1.pem, rejectUnauthorized: true, minVersion: 'TLSv1.2' }` (`CN=ISRG Root X1`, valid to `Jun 4 2035`) |
| 4 | Backup import | `PASS` | Imported cleanly in 11s with `0` SQL compatibility errors and `0` adjustments to the original backup |
| 5 | Table & row count verification | `PASS` | `17 / 17` tables, **`219 / 219` total rows match exactly** |
| 6 | Referential integrity verification | `PASS` | `0` orphaned rows (`singer_profiles: 0`, `payments: 0`, `reviews: 0`) |
| 7 | Backend read-only cloud tests | `PASS` | All `8 / 8` endpoints passed over TLS against TiDB Cloud |
| 8 | Compatibility issues / adjustments | `PASS` | None required on backup SQL (`0` modifications) |
| 9 | Security review | `PASS` | Zero passwords/tokens exposed; `.env.tidb` ignored by `.gitignore`; `backend/.env` untouched |
| 10 | Local MySQL unchanged | `PASS` | Zero writes/drops/resets to local `127.0.0.1:3306/singerhire` |
| 11 | No deployment performed | `PASS` | No Render deploy, no git push, no frontend `VITE_API_URL` change |
| 12 | Remaining blockers before Render deploy | `INFO` | Configure Brevo HTTPS API key (`BREVO_API_KEY`, `MAIL_FROM`) and Render env vars when ready to deploy |

---

## 2. Table-by-Table Row Count Comparison

| Table | Backup Rows | Cloud Rows | Result |
|---|---:|---:|:---:|
| `categories` | 10 | 10 | `PASS` |
| `hiring_requests` | 18 | 18 | `PASS` |
| `notifications` | 34 | 34 | `PASS` |
| `password_reset_otps` | 5 | 5 | `PASS` |
| `payments` | 2 | 2 | `PASS` |
| `platform_settings` | 1 | 1 | `PASS` |
| `reviews` | 10 | 10 | `PASS` |
| `revoked_tokens` | 27 | 27 | `PASS` |
| `singer_availability` | 10 | 10 | `PASS` |
| `singer_portfolio` | 10 | 10 | `PASS` |
| `singer_profiles` | 12 | 12 | `PASS` |
| `singer_services` | 11 | 11 | `PASS` |
| `support_tickets` | 10 | 10 | `PASS` |
| `support_ticket_messages` | 10 | 10 | `PASS` |
| `users` | 26 | 26 | `PASS` |
| `user_favourites` | 22 | 22 | `PASS` |
| `user_settings` | 1 | 1 | `PASS` |
| **TOTAL** | **219** | **219** | **`PASS`** |

---

## 3. Backend Read-Only Cloud API Verification (`TiDB Cloud TLS`)

| Endpoint | Result | Status |
|---|---|---|
| `GET /api/v1/health` | `{"ok":true,"service":"singerhire-backend","database":"connected"}` | `PASS` |
| `GET /api/v1/auth/session` | `authenticated=false` | `PASS` |
| `GET /api/v1/singers` | `count=11` approved singers | `PASS` |
| `GET /api/v1/public/categories` | `count=10` | `PASS` |
| `GET /api/v1/admin/users` | `count=26` | `PASS` |
| `GET /api/v1/hiring-requests/admin/all` | `count=18` | `PASS` |
| `GET /api/v1/payments/admin` | `total=2` | `PASS` |
| `GET /api/v1/notifications` | `count=6` | `PASS` |

---

## 4. Future Render Backend Environment Variable Names

Set these in **Render Dashboard → Environment** when you are ready to deploy (never commit real values):
- `NODE_ENV=production`, `NODE_VERSION=20`, `COOKIE_SAME_SITE=none`, `CORS_ORIGIN=https://<your-frontend>.onrender.com`
- `DB_HOST`, `DB_PORT=4000`, `DB_NAME=singerhire`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=true`, `DB_SSL_CA=./certs/isrgrootx1.pem`
- `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `BCRYPT_ROUNDS=12`, `ALLOW_DEMO_PAYMENTS=false`
- `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `MAIL_FROM`, `MAIL_FROM_NAME=SingerHire`

---

*Stopped cleanly as instructed. No Render deployment, git push, or frontend configuration change was performed.*
