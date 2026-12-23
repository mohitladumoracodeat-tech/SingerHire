# SingerHire — Firebase Migration Preflight Report (Phase 3A Dry Run)

**Mode:** DRY RUN ONLY (no Firebase Auth users created, no Firestore writes, no TiDB access)  
**Target Firebase Project:** `singerhire`  
**Source Backup:** `D:/MOHIT/SingerHire_Backups/tidb_2026-12-23T10-12-49/tidb_full_backup.json`  
**Generated:** 2026-12-23T11:39:09.976Z

## Summary Counts
| Metric | Expected | Actual | Status |
|---|---:|---:|---|
| Source tables | 17 | 17 | **PASS** |
| Source rows total | 229 | 229 | **PASS** |
| Firestore migrated rows (15 collections) | 191 | 191 | **PASS** |
| Retired auth-legacy rows excluded | 38 | 38 | **PASS** |
| Firebase Auth users | 28 | 28 | **PASS** |

## Firebase Auth & Bcrypt Validation
| Check | Result | Status |
|---|---|---|
| Valid bcrypt hashes (`$2b$10$` / `$2b$12$`) | 28 / 28 | **PASS** |
| Duplicate deterministic UIDs (`sh_<legacyId>`) | 0 | **PASS** |
| Duplicate emails | 0 | **PASS** |
| Roles breakdown | `{"admin":1,"user":14,"singer":13}` | **PASS** |

## Dry-Run Image Compression (Sharp — In-Memory Only)
- `user_settings[1].photo_url`: **62,943 B** → **59,483 B** (5.5% reduction, under 1 MiB: **true**) — **PASS**
- `user_settings[173].photo_url`: **10,31,767 B** → **8,303 B** (99.2% reduction, under 1 MiB: **true**) — **PASS**

## Table-by-Table Status
| Table | Rows | Action | Status |
|---|---:|---|---|
| `categories` | 10 | MIGRATE | **PASS** |
| `hiring_requests` | 18 | MIGRATE | **PASS** |
| `notifications` | 34 | MIGRATE | **PASS** |
| `password_reset_otps` | 6 | RETIRED | **PASS** |
| `payments` | 2 | MIGRATE | **PASS** |
| `platform_settings` | 1 | MIGRATE | **PASS** |
| `reviews` | 10 | MIGRATE | **PASS** |
| `revoked_tokens` | 32 | RETIRED | **PASS** |
| `singer_availability` | 10 | MIGRATE | **PASS** |
| `singer_portfolio` | 10 | MIGRATE | **PASS** |
| `singer_profiles` | 13 | MIGRATE | **PASS** |
| `singer_services` | 11 | MIGRATE | **PASS** |
| `support_ticket_messages` | 10 | MIGRATE | **PASS** |
| `support_tickets` | 10 | MIGRATE | **PASS** |
| `user_favourites` | 22 | MIGRATE | **PASS** |
| `user_settings` | 2 | MIGRATE | **PASS** |
| `users` | 28 | MIGRATE | **PASS** |

## Remaining Blocker
- **Manual Firebase Console Check:** Confirm **Email/Password** provider is **Enabled** in **Firebase Console → Authentication → Sign-in method** before executing Phase 3B (actual Auth import + Firestore migration).
