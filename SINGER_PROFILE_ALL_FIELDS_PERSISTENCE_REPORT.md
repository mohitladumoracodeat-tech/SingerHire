# SINGER PROFILE — ALL FIELDS PERSISTENCE AUDIT REPORT

**Date:** 2026-12-22  
**Target Environment:** Local frontend (`http://localhost:4173`), local backend (`http://localhost:5000`), local MySQL (`127.0.0.1:3306`, database `singerhire`)  
**Files Modified:**
- [SingerProfilePage.jsx](file:///d:/MOHIT/SingerHire/frontend/src/pages/singer/SingerProfilePage.jsx)
- [singerRoutes.js](file:///d:/MOHIT/SingerHire/backend/src/routes/singerRoutes.js)

---

## 1. Bugs Found & Fixed

1. **`photoUrl` vs `profilePhoto` mismatch (`FIXED`):** `useEffect` and `handleSave` used `form.profilePhoto`, while `ImageUploadField` and the card `<img>` used `form.photoUrl`. Unified all references to `form.photoUrl` and added `LEFT JOIN user_settings` / upsert in `GET` & `PUT /api/v1/singer/profile`.
2. **`Performance Format` (`soloOrBand` vs `format`) mismatch (`FIXED`):** `<Select label="Performance Format">` read/wrote `form.format`, while `useEffect` and `handleSave` used `form.soloOrBand`. Unified to `form.soloOrBand`.
3. **`Social Media Link` (`socialLink` vs `socialLinks.instagram`) mismatch (`FIXED`):** `<Input label="Social Media Link">` read/wrote `form.socialLink`, while `useEffect` and `handleSave` used `form.socialLinks.instagram`. Unified to `form.socialLink`.
4. **`Cancel` button crash (`FIXED`):** Clicking **Cancel** called undefined `getSingerProfileData(user)` (`ReferenceError`). Replaced with `savedForm` state loaded from MySQL.
5. **`PUT /api/v1/singer/profile` overwriting omitted fields (`FIXED`):** Backend now reads the existing row first, updates **only** explicitly provided (`!== undefined`) fields, preserves all omitted fields, and returns the freshly queried `profile` object from MySQL.

---

## 2. Complete Field Mapping Table (`SingerProfilePage.jsx`)

| UI Field | Form State Key | API Key (`PUT`/`GET`) | MySQL Table.Column | Persistence Status |
|---|---|---|---|---|
| Stage Name | `stageName` | `stageName` | `singer_profiles.stage_name` | **`PASS` (persists)** |
| City | `city` | `city` | `users.city` | **`PASS` (persists)** |
| Bio | `bio` | `bio` | `singer_profiles.bio` | **`PASS` (persists)** |
| Genres (multi-select) | `genres` | `primaryGenre`, `additionalGenres` | `singer_profiles.primary_genre`, `additional_genres` | **`PASS` (persists)** |
| Languages (multi-select) | `languages` | `languages` | `singer_profiles.languages` | **`PASS` (persists)** |
| Years of Experience | `experience` | `experienceYears` | `singer_profiles.experience_years` | **`PASS` (persists)** |
| Performance Format | `soloOrBand` | `performanceType` | `singer_profiles.performance_type` | **`PASS` (fixed & persists)** |
| Social Media Link | `socialLink` | `socialLink` | `singer_profiles.social_link` | **`PASS` (fixed & persists)** |
| Profile Photo | `photoUrl` | `photoUrl` | `user_settings.photo_url` | **`PASS` (fixed & persists)** |
| Cover Photo | `coverUrl` | — | *No column in schema* | **`NEEDS SCHEMA COLUMN`** |
| Instruments | `instruments` | — | *No column in schema* | **`NEEDS SCHEMA COLUMN`** |
| Performance Styles | `performanceStyles` | — | *No column in schema* | **`NEEDS SCHEMA COLUMN`** |
| Special Skills | `specialSkills` | — | *No column in schema* | **`NEEDS SCHEMA COLUMN`** |
| External Music Link | `musicLink` | — | *No column in schema* | **`NEEDS SCHEMA COLUMN`** |
| External Video Link | `videoLink` | — | *No column in schema* | **`NEEDS SCHEMA COLUMN`** |

> **Backend-supported fields preserved on partial save (edited in Services/Onboarding, not overwritten by `PUT /profile`):** `location`, `event_types`, `starting_price`, `pricing_unit`, `service_description`.

---

## 3. Verification Summary

- **Browser E2E (`Save → Dashboard → Refresh → Logout/Login`):** Verified for `singer01@singerhire.test` (`city`, `bio`, `starting_price`/`location` preservation, `singer02` isolation, and full DB restoration).
- **Schema Check:** No schema changes made without approval. To persist the 6 extra UI fields (`coverUrl`, `instruments`, `performanceStyles`, `specialSkills`, `musicLink`, `videoLink`), add corresponding columns to `singer_profiles` when you approve a migration.
- **TiDB Cloud / Render / Git:** Completely untouched.
