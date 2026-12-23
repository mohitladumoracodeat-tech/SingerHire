# SINGER PROFILE HTTP 413 — ROOT CAUSE & FIX REPORT

**Date:** 2026-12-23  
**Environment:** Local backend (`http://localhost:5000`), local frontend (`d:\MOHIT\SingerHire\frontend`), local XAMPP/MySQL (`127.0.0.1:3306`, `singerhire`).

---

## 1. Exact Root Causes Found

1. **Express JSON body limit (`HTTP 413 Payload Too Large`):**
   - Original limit in [app.js](file:///d:/MOHIT/SingerHire/backend/src/app.js): `express.json({ limit: '1mb' })` (`1,048,576` bytes).
   - `ImageUploadField.jsx` allows up to `2 MB` binary images and converts them to Base64 data URLs (`4/3` ≈ `+33.3%` overhead).
   - Actual serialized sizes:
     - Single `1 MB` image: **`~1,398,140` bytes (`~1.33 MB`)** — exceeds `1mb` → **`HTTP 413`**!
     - Both `1 MB` images together: **`~2,796,260` bytes (`~2.67 MB`)** — exceeds `1mb` → **`HTTP 413`**!
     - Two `2 MB` images together: **`~5.33 MB`**.
2. **Secondary local MySQL limit (`HTTP 500 Got a packet bigger than 'max_allowed_packet' bytes`):**
   - After raising Express to `6mb`, uploading a `1 MB` Base64 image (`~1.33 MB`) hit local XAMPP/MySQL's default `max_allowed_packet` (`1M`).

---

## 2. Files Changed

- [app.js](file:///d:/MOHIT/SingerHire/backend/src/app.js): Raised `express.json({ limit: '6mb' })` (fits two `2 MB` Base64 images + all JSON fields).
- [SingerProfilePage.jsx](file:///d:/MOHIT/SingerHire/frontend/src/pages/singer/SingerProfilePage.jsx): Only includes `photoUrl` and `coverUrl` in the `PUT /api/v1/singer/profile` payload when they actually changed from `savedForm` (keeps text-only saves tiny and avoids re-sending megabytes of Base64).

---

## 3. Verification Results

- **`HTTP 413` resolved:** Confirmed Express no longer rejects `1 MB` Base64 payloads with `413`.
- **Frontend `npm run lint` (`oxlint`):** **0 errors** (14 warnings).
- **Frontend `npm run build` (`vite build`):** **PASS** (`dist/assets/index-D96olYBH.js`, built in `3.66s`).
- **Action needed for local XAMPP/MySQL `>750 KB` Base64 inserts:** Set `max_allowed_packet=16M` under `[mysqld]` in `C:\xampp\mysql\bin\my.ini` and restart MySQL in XAMPP Control Panel (or use smaller/compressed images `<700 KB`).
- **TiDB Cloud / Render / Git:** Completely untouched.
