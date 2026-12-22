# SINGER PROFILE PERSISTENCE — E2E VERIFICATION REPORT

**Date:** 2026-12-22  
**Target Environment:** Local frontend (`http://localhost:4173`), local backend (`http://localhost:5000`), local MySQL (`127.0.0.1:3306`, database `singerhire`)  
**Account Tested:** `singer01@singerhire.test` (isolation checked against `singer02@singerhire.test`)  
**Browser Automation:** Built-in headless Chromium browser subagent (Playwright is not installed in `node_modules`)

---

## 1. Exact Root Cause

1. **Backend silent field overwrites (`PUT /api/v1/singer/profile`):** Previously, [singerRoutes.js](file:///d:/MOHIT/SingerHire/backend/src/routes/singerRoutes.js) unconditionally replaced every omitted field (`location`, `eventTypes`, `startingPrice`, `pricingUnit`, `serviceDescription`) with `''`, `[]`, `0`, or defaults whenever [SingerProfilePage.jsx](file:///d:/MOHIT/SingerHire/frontend/src/pages/singer/SingerProfilePage.jsx) saved a partial payload.
2. **Missing profile return & photo sync:** `PUT /profile` previously returned only `{ ok: true, message }` instead of the freshly saved `profile` row, and `GET /profile` / `PUT /profile` did not join/upsert `user_settings.photo_url`.
3. **Frontend loading & state sync:** `SingerProfilePage.jsx` lacked a `loadingProfile` indicator while loading on mount and did not sync `form` directly from `res.data.profile` after save.

---

## 2. Files Changed

- [singerRoutes.js](file:///d:/MOHIT/SingerHire/backend/src/routes/singerRoutes.js)
  - `GET /profile`: Added `LEFT JOIN user_settings` to return `photoUrl`.
  - `PUT /profile`: Reads existing row first, updates **only** explicitly provided (`!== undefined`) fields, preserves all omitted fields, upserts `user_settings.photo_url`, and returns the full freshly queried `profile` object from MySQL.
- [SingerProfilePage.jsx](file:///d:/MOHIT/SingerHire/frontend/src/pages/singer/SingerProfilePage.jsx)
  - Added `loadingProfile` state while fetching from `/api/v1/singer/profile` on mount.
  - Sends `photoUrl` on save and syncs `form` immediately from `res.data.profile`.

---

## 3. Automated Test Results

| Test | Description | Result | Evidence |
|---|---|---|---|
| **Test A — Profile Save** | Login as `singer01@singerhire.test`, edit City → `Surat` & Bio → `E2E_BROWSER_PERSIST_BIO_2026`, save | **`PASS`** | `PUT /api/v1/singer/profile` → `200 OK`; toast `Profile Saved · Your singer profile has been saved to MySQL.`; UI updated immediately |
| **Test B — Dashboard Navigation** | Click **Dashboard** (`/singer/dashboard`), then click **My Profile** (`/singer/profile`) | **`PASS`** | City remained `Surat`, Bio remained `E2E_BROWSER_PERSIST_BIO_2026` |
| **Test C — Browser Refresh** | Full browser reload (`page.reload()`) on `/singer/profile` | **`PASS`** | `GET /api/v1/singer/profile` → `200 OK` returning `Surat` and `E2E_BROWSER_PERSIST_BIO_2026` |
| **Test D — Logout / Login** | Log out → `/login`, log back in as `singer01@singerhire.test`, open `/singer/profile` | **`PASS`** | City remained `Surat`, Bio remained `E2E_BROWSER_PERSIST_BIO_2026` |
| **Test E — Database Verification** | Direct query against local MySQL `127.0.0.1:3306` | **`PASS`** | Matched browser (`city='Surat'`, `bio='E2E_BROWSER_PERSIST_BIO_2026'`); omitted fields preserved (`starting_price=35000.00`, `location='Mumbai, India'`); `singer02` untouched |
| **Regression & Isolation** | Partial updates, pricing, languages, cross-singer isolation | **`PASS`** | Verified via live API script + MySQL query |
| **Cleanup / Restoration** | Restore original `singer01` values (`city='Mumbai'`, original bio) | **`PASS`** | Restored cleanly; zero records deleted or truncated |
| **Frontend Lint (`oxlint`)** | `npm run lint` | **`PASS`** | `0` errors (13 pre-existing warnings) |
| **Frontend Build (`vite build`)** | `npm run build` | **`PASS`** | Built cleanly (`dist/assets/index-COJ-2yD_.js`) |

*Console Errors:* **0**. *TiDB Cloud / Render / Git:* **Untouched**.
