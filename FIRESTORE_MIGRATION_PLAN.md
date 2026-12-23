# SingerHire — Firestore Migration Plan

## Step-by-Step Execution Order

1. **Backup Verification** *(DONE)*
   - Verified TiDB Cloud backup at `D:\MOHIT\SingerHire_Backups\tidb_2026-12-23T10-12-49\tidb_full_backup.json` (17 tables, 229 rows).
2. **Firebase Auth Import (28 users)**
   - Deterministic UID mapping: `uid = "sh_" + legacyId`.
   - Import using `auth.importUsers()` with `algorithm: 'BCRYPT'`.
   - Assign Custom Claims (`role`, `legacyId`, `accountStatus`, `approvalStatus`).
   - Verify `auth.listUsers()` returns `28` users.
3. **Image Size Normalization**
   - Re-compress `user_settings.photo_url` (max source size `1,031,767` bytes) via `sharp` (`800×800` WebP) before writing to `userSettings/{uid}` so every Firestore document is well below 1 MiB.
4. **Firestore Data Migration (15 collections, 191 migrated rows)**
   - Order: `users` (28) → `userSettings` (2) → `singerProfiles` (13) → `categories` (10) → `platformSettings` (1) → `singerServices` (11) → `singerPortfolio` (10) → `singerAvailability` (10) → `hiringRequests` (18) → `payments` (2) → `reviews` (10) → `notifications` (34) → `userFavourites` (22) → `supportTickets` (10) → `supportTicketMessages` (10 subcollection docs).
   - Retired (not migrated): `password_reset_otps` (6), `revoked_tokens` (32).
   - Use idempotent batched writes (`<= 500` ops per batch).
5. **Post-Migration Count & Integrity Check**
   - Compare exact row count per table vs document count per Firestore collection.
   - Verify relationships (`singerUid`, `userUid`, `bookingId`, `hiringRequestId`).
6. **Backend Migration**
   - Replace `mysql2` pool queries in all 9 route modules and 6 services with Firestore Admin SDK calls + Firebase Auth token verification middleware.
   - Keep `sharp` image compression and existing REST API response shapes unchanged.
7. **Frontend Migration**
   - Update `AuthContext.jsx` to use Firebase Auth Web SDK (`signInWithEmailAndPassword`, `onIdTokenChanged`, `sendPasswordResetEmail`).
   - Update `apiClient.js` to attach fresh Firebase ID token (`Authorization: Bearer <idToken>`).
8. **QA & Cleanup**
   - Run frontend lint, production build, backend tests, and cross-role E2E QA (User, Singer, Admin).
   - Only after full sign-off: remove `mysql2` / TiDB code and env dependencies.

## Risks & Open Decisions
- **Risk 1 (1 MiB doc limit):** `user_settings.photo_url` is 1,031,767 bytes in TiDB backup; must be re-compressed with `sharp` before Firestore write.
- **Risk 2 (Email/Password provider):** Must be confirmed **Enabled** in Firebase Console before Auth import/login testing.
- **Risk 3 (No Firebase Storage / Cloudinary):** Future large image uploads must enforce strict post-compression size cap (`<= 700 KB`) so Firestore documents never hit 1 MiB.
