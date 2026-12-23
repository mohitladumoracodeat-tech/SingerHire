# SingerHire — Phase 4C Stage 2 Firebase Auth & User Profile Report

**Date:** 2026-12-23  
**Scope:** Stage 2 — Firebase Auth & User Profiles (`users`, `userSettings`)

## Files Created
1. [`backend/src/services/firebaseUserService.js`](file:///d:/MOHIT/SingerHire/backend/src/services/firebaseUserService.js)
   - `getUserProfile(uid)`: merges `users/{uid}` and `userSettings/{uid}` with exact existing API response shape.
   - `updateUserProfile(uid, payload)`: validates required `name` & `city`, supports partial updates, preserves `sharp` image compression (`compressImageOrPassthrough(..., 'profile')`), and writes atomically to `users` + `userSettings`.
   - `deactivateUser(uid)`: marks `accountStatus: 'Suspended'`, disables Firebase Auth user, updates Custom Claims, and revokes refresh tokens.
2. [`backend/tests/stage2FirebaseAuthUser.test.js`](file:///d:/MOHIT/SingerHire/backend/tests/stage2FirebaseAuthUser.test.js)
   - 3 mocked unit tests covering `getUserProfile`, `updateUserProfile`, and `deactivateUser`.

## Test Results
- `node --test tests/stage2FirebaseAuthUser.test.js` → **3 / 3 PASS** (`0` failures).
- Existing **28** Firebase Auth users (`sh_<legacyId>`, `BCRYPT` hashes preserved) remain completely untouched.

## Safety Confirmation
- TiDB Cloud, original backup JSON, Stage 3–9 modules, `mysql2`, frontend, Render, and Git remain untouched.
