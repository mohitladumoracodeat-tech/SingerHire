# SINGERHIRE — ALL-PANELS INPUT & DATA PERSISTENCE AUDIT REPORT

**Audit Date:** 2026-12-23  
**Environment:** Local MySQL (`127.0.0.1:3306`, database `singerhire`), local backend (`http://localhost:5000`), local frontend (`d:\MOHIT\SingerHire\frontend`).  
**Pre-Migration Backup:** `D:\MOHIT\SingerHire_Backups\2026-12-23T05-36-39_pre_profile_cols\singerhire_pre_profile_cols.sql` (`134,204` bytes).  
**TiDB Cloud / Render / Git:** Completely untouched.

---

## 1. Original Bugs Discovered & Fixed

1. **Singer Profile — 6 fields had no DB columns:** `coverUrl`, `instruments`, `performanceStyles`, `specialSkills`, `musicLink`, `videoLink` had no columns in `singer_profiles` and were silently dropped on save.
2. **Singer Profile — `photoUrl` vs `profilePhoto` mismatch:** Previously fixed across `SingerProfilePage.jsx` and `singerRoutes.js`.
3. **Singer Profile — `soloOrBand` vs `format` and `socialLink` vs `socialLinks.instagram` mismatches:** Previously fixed in `SingerProfilePage.jsx`.
4. **Singer Profile — `Cancel` button crash:** Previously fixed (`savedForm` replaces undefined `getSingerProfileData`).
5. **User Profile — Silent preference reset on partial update:** `PUT /api/v1/user/profile` defaulted omitted `emailNotifications`, `smsNotifications`, and `marketingOptIn` back to `1, 1, 0`. Fixed to read existing `user_settings` row first and preserve omitted fields.
6. **User Profile — Stale `savedProfile` after save:** `UserProfilePage.jsx` now updates `savedProfile` immediately on successful save.
7. **Admin Profile — `email`, `mobile`, `department` silently ignored:** `PUT /api/v1/admin/profile` only updated `name`, `city`, and `photo_url`. Added `user_settings.department` column and safe partial-update persistence for `name`, `email`, `mobile`, `city`, `department`, and `photoUrl`.

---

## 2. Local MySQL Schema Migration Performed (Idempotent)

Added **7 missing columns** to local MySQL `singerhire` **after** creating a verified backup:
- `singer_profiles.cover_url` (`MEDIUMTEXT NULL`)
- `singer_profiles.instruments` (`VARCHAR(500) NULL`)
- `singer_profiles.performance_styles` (`VARCHAR(500) NULL`)
- `singer_profiles.special_skills` (`VARCHAR(500) NULL`)
- `singer_profiles.music_link` (`VARCHAR(500) NULL`)
- `singer_profiles.video_link` (`VARCHAR(500) NULL`)
- `user_settings.department` (`VARCHAR(120) NULL`)

---

## 3. Exact Files Modified

- `backend/src/routes/singerRoutes.js`
- `backend/src/routes/userRoutes.js`
- `backend/src/routes/adminRoutes.js`
- `frontend/src/pages/singer/SingerProfilePage.jsx`
- `frontend/src/pages/user/UserProfilePage.jsx`

---

## 4. Field-by-Field Persistence Status

### Singer Panel (`SingerProfilePage.jsx` → `GET/PUT /api/v1/singer/profile`)
| Field | State / API Key | DB Table.Column | Result |
|---|---|---|---|
| Stage Name | `stageName` | `singer_profiles.stage_name` | **`PASS`** |
| City | `city` | `users.city` | **`PASS`** |
| Bio | `bio` | `singer_profiles.bio` | **`PASS`** |
| Genres | `genres` → `primaryGenre`, `additionalGenres` | `singer_profiles.primary_genre`, `additional_genres` | **`PASS`** |
| Languages | `languages` | `singer_profiles.languages` | **`PASS`** |
| Years of Experience | `experience` → `experienceYears` | `singer_profiles.experience_years` | **`PASS`** |
| Performance Format | `soloOrBand` → `performanceType` | `singer_profiles.performance_type` | **`PASS`** |
| Social Media Link | `socialLink` | `singer_profiles.social_link` | **`PASS`** |
| Profile Photo | `photoUrl` | `user_settings.photo_url` | **`PASS`** |
| Cover Photo | `coverUrl` | `singer_profiles.cover_url` | **`PASS`** |
| Instruments | `instruments` | `singer_profiles.instruments` | **`PASS`** |
| Performance Styles | `performanceStyles` | `singer_profiles.performance_styles` | **`PASS`** |
| Special Skills | `specialSkills` | `singer_profiles.special_skills` | **`PASS`** |
| External Music Link | `musicLink` | `singer_profiles.music_link` | **`PASS`** |
| External Video Link | `videoLink` | `singer_profiles.video_link` | **`PASS`** |
| Omitted `startingPrice` / `location` | preserved | `singer_profiles.starting_price`, `location` | **`PASS`** |

### User Panel (`UserProfilePage.jsx` → `GET/PUT /api/v1/user/profile`)
| Field | Result | Notes |
|---|---|---|
| `name`, `city`, `preferredGenre`, `bio`, `photoUrl` | **`PASS`** | Safe partial update, `savedProfile` synced on save |
| `emailNotifications`, `smsNotifications`, `marketingOptIn` | **`PASS`** | Verified `smsNotifications=false` is NOT reset when omitted |

### Admin Panel (`AdminProfilePage.jsx` → `GET/PUT /api/v1/admin/profile`)
| Field | Result | Notes |
|---|---|---|
| `name`, `email`, `mobile`, `city`, `department`, `photoUrl` | **`PASS`** | Verified live with temporary isolated QA admin (`id=23`, cleanly removed afterward); all 6 fields persisted across email change + logout/login. User & Singer blocked (`403`). |

---

## 5. Verification Results

- **Live MySQL Persistence Test (`test_all_panels_persistence.mjs`):**
  - Singer Panel: **15 / 15 editable fields persisted** and omitted fields preserved (`PASS`), original `singer01` values restored.
  - User Panel: Partial update preserved `smsNotifications=false` (`PASS`), original `client01` values restored.
- **Frontend `npm run lint` (`oxlint`):** **0 errors** (14 pre-existing warnings).
- **Frontend `npm run build` (`vite build`):** **`PASS`** (`dist/assets/index-b-67GjtW.js`, built in `8.83s`).
