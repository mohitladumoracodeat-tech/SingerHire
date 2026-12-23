# SingerHire — Phase 4A Backend Firebase Integration Plan

**Mode:** ANALYSIS ONLY (no source code, Firestore, Auth, TiDB, Git, or Render modifications)  
**Target Firebase Project:** `singerhire` (`28` Auth users, `191` Firestore docs across `15` collections)

---

## 1. Current MySQL/TiDB Dependency Inventory
| Layer | Files | MySQL/TiDB Usage |
|---|---|---|
| DB Config & Init | `src/config/db.js`, `src/config/env.js`, `src/db/migrate.js`, `src/db/createAdmin.js`, `src/db/seedLocalDev.js`, `src/db/schema.sql` | `mysql2/promise` pool, SSL/TLS config, SQL schema |
| Auth & Middleware | `src/middleware/auth.js`, `src/services/authService.js`, `src/controllers/authController.js`, `src/routes/authRoutes.js`, `src/utils/jwt.js` | User lookup, `bcrypt`, JWT signing, `revoked_tokens`, `password_reset_otps` |
| Core Services | `src/services/adminService.js`, `src/services/hiringRequestService.js`, `src/services/notificationService.js`, `src/services/paymentService.js` | SQL queries, `FOR UPDATE` transactions |
| Route Modules | `adminRoutes.js`, `hiringRequestRoutes.js`, `notificationRoutes.js`, `paymentRoutes.js`, `reviewRoutes.js`, `singerRoutes.js`, `supportRoutes.js`, `userRoutes.js` | Direct `pool.query(...)` calls |
| Inline Routes | `src/app.js` | `GET /api/v1/health`, `/api/v1/public/cms`, `/api/v1/public/categories` |
| Image Service | `src/services/imageCompressionService.js` | **NO SQL dependency** — `sharp` WebP compression preserved as-is |

---

## 2. API-by-API Firestore Mapping
| Route Prefix | Firestore Collection(s) | Key Notes |
|---|---|---|
| `/api/v1/health` | Firestore connectivity check | Replace `checkDbHealth` with lightweight `db.listCollections()` |
| `/api/v1/public/cms` | `platformSettings/cms` | Direct `.doc('cms').get()` |
| `/api/v1/public/categories` | `categories` | Query `active == true`, sort in-memory by `type`, `name` |
| `/api/v1/auth/*` | Firebase Auth + `users/{uid}` + `singerProfiles/{uid}` | Verify ID token via `getFirebaseAuth().verifyIdToken(token, true)` |
| `/api/v1/singers/*` | `singerProfiles`, `users`, `userSettings`, `reviews` | Filter `approvalStatus == 'Approved'`, join user photo & avg rating |
| `/api/v1/singer/*` | `singerProfiles`, `singerServices`, `singerPortfolio`, `singerAvailability`, `userSettings` | Scope all queries by `singerUid == req.auth.uid` |
| `/api/v1/user/*` | `users`, `userSettings`, `userFavourites` | Deterministic favourite doc ID `${userUid}_${singerKey}` |
| `/api/v1/hiring-requests/*` | `hiringRequests`, `singerAvailability`, `payments`, `notifications` | `db.runTransaction` on `Pending -> Accepted` conflict check |
| `/api/v1/payments/*` | `payments`, `hiringRequests` | Scope by `userUid` / `singerUid` / `admin` |
| `/api/v1/reviews/*` | `reviews`, `hiringRequests`, `notifications` | Doc ID `reviews/{hiringRequestId}` enforces 1 review per booking |
| `/api/v1/notifications/*` | `notifications` | Scope by `recipientUid == req.auth.uid`; `dedupeKey` as doc ID |
| `/api/v1/support/*` | `supportTickets`, `supportTickets/{id}/messages` | Subcollection ordered by `createdAt` |
| `/api/v1/admin/*` | All collections | Protected by `req.auth.role === 'admin'` |

---

## 3. Authentication & Custom Claims Strategy
1. **Middleware (`src/middleware/auth.js`)**:
   - Read `Authorization: Bearer <Firebase ID Token>` header.
   - Verify using `getFirebaseAuth().verifyIdToken(token, true)`.
   - Extract `uid`, `email`, and Custom Claims (`role`, `legacyId`, `accountStatus`, `approvalStatus`).
   - Block suspended accounts (`accountStatus !== 'Active'` → `403`).
   - Block unapproved singers on operational `/singer/*` routes (`approvalStatus !== 'Approved'` → `403`).
2. **Registration**:
   - Create user in Firebase Auth via Admin SDK (or client SDK + backend sync), write `users/{uid}` (and `singerProfiles/{uid}` for singers with `approvalStatus: 'Pending Review'`), and set Custom Claims.
3. **Password Reset**:
   - Replace custom OTP endpoints with Firebase Auth `sendPasswordResetEmail()` on the frontend (or Admin SDK link generation).

---

## 4. Image Handling Compatibility
- Keep `backend/src/services/imageCompressionService.js` (`sharp` WebP compression: profile 800×800, cover 1600×900, portfolio 1600×1600) completely untouched.
- Enforce post-compression size cap (`<= 700 KB`) before Firestore write so no document ever approaches Firestore's 1 MiB limit.
- Store `photoUrl` in `userSettings/{uid}` and `coverUrl` in `singerProfiles/{uid}`.

---

## 5. Required Firestore Security Rules & Indexes
- **Security Rules**: Lock down direct client read/write (`allow read, write: if false;`) while all API traffic flows through the Express backend using Firebase Admin SDK.
- **Composite Indexes**: Create the 9 indexes documented in `FIRESTORE_DATABASE_ARCHITECTURE.md` (or sort small result sets in memory inside the backend to avoid index deployment delays during initial rollout).

---

## 6. Ordered Implementation & Testing Phases
1. **Phase 4B**: Create Firestore auth middleware + repository helpers (no deletion of MySQL code yet).
2. **Phase 4C**: Migrate backend routes & services to Firestore (preserving exact REST API response shapes).
3. **Phase 4D**: Update frontend `AuthContext.jsx` & `apiClient.js` to use Firebase Auth Web SDK & ID tokens.
4. **Phase 4E**: Full QA across Public, User, Singer, and Admin panels (real-browser + API tests).
5. **Phase 5**: Remove `mysql2` and TiDB dependencies only after Phase 4E passes 100%.
