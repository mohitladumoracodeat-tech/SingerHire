# SINGERHIRE — LOCAL MYSQL BACKUP REPORT

**Backup Date (UTC):** `2026-12-21T07:24:37.510Z`  
**Database Name:** `singerhire` (local XAMPP/MySQL)  
**Tool Used:** `C:\xampp\mysql\bin\mysqldump.exe`  
**Status:** **`PASS` — Complete, verified backup created outside repository**

---

## 1. Backup File Details

| Field | Value |
|---|---|
| **Backup File Path** | `D:\MOHIT\SingerHire_Backups\2026-12-21T07-24-37\singerhire_full_backup.sql` |
| **File Size** | `1,097,411` bytes (`1,071.69 KB`) |
| **Character Encoding** | `utf8mb4` (`--default-character-set=utf8mb4 --hex-blob`) |
| **Consistency Flags** | `--single-transaction --routines --triggers --events --add-drop-table --complete-insert` |
| **Stored Outside Repo** | Yes (`D:\MOHIT\SingerHire_Backups\...` — not tracked by Git) |
| **Credentials Exposed** | None (`MYSQL_PWD` passed via process environment only) |

---

## 2. Database Object & Dump Verification

| Check | Live MySQL | SQL Backup File | Status |
|---|---|---|---|
| **Base Tables** | `17` | `17` `CREATE TABLE` statements | `PASS` |
| **Tables with Data (`INSERT INTO`)** | `17` (all non-empty) | `17` tables with `INSERT INTO` | `PASS` |
| **Views** | `0` | `0` | `PASS` |
| **Triggers** | `0` | `0` | `PASS` |
| **Routines (Procedures / Functions)** | `0` | `0` | `PASS` |
| **Events** | `0` | `0` | `PASS` |
| **Dump Completion Footer** | — | `-- Dump completed` marker present | `PASS` |

---

## 3. Exact Live Table Row Counts at Backup Time

| Table | Exact Rows |
|---|---|
| `categories` | 10 |
| `hiring_requests` | 18 |
| `notifications` | 34 |
| `password_reset_otps` | 5 |
| `payments` | 2 |
| `platform_settings` | 1 |
| `reviews` | 10 |
| `revoked_tokens` | 27 |
| `singer_availability` | 10 |
| `singer_portfolio` | 10 |
| `singer_profiles` | 12 |
| `singer_services` | 11 |
| `support_tickets` | 10 |
| `support_ticket_messages` | 10 |
| `users` | 26 |
| `user_favourites` | 22 |
| `user_settings` | 1 |

**Total Records Backed Up:** `219` rows across `17` tables.

---

*No database records were modified, no tables were dropped/truncated, no migrations were executed, and the backup file was not committed to Git or uploaded anywhere.*
