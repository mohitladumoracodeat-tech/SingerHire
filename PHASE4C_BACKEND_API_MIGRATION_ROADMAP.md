# SingerHire — Phase 4C Backend API Migration Roadmap

**Mode:** ANALYSIS ONLY (no source code, Firestore, Auth, TiDB, Git, or Render modifications)  
**Prerequisite Completed:** Phase 4B (`firebaseAuth.js`, `firestoreService.js`, 6/6 tests PASS)

---

## Recommended Staged Migration Order (9 Stages)

| Stage | Feature Group | Files to Migrate | Firestore Collections | Key Dependencies & Risks |
|---:|---|---|---|---|
| **1** | **Health, Public CMS & Categories** | `src/app.js` (`/health`, `/public/cms`, `/public/categories`) | `platformSettings`, `categories` | Zero auth dependency; safest smoke-test entry point. |
| **2** | **Authentication & User Profiles** | `authRoutes.js`, `authController.js`, `authService.js`, `userRoutes.js` | Firebase Auth, `users`, `userSettings`, `singerProfiles` | Replaces JWT/bcrypt lookup with `verifyIdToken`; must set Custom Claims (`role`, `legacyId`, `accountStatus`, `approvalStatus`) on registration. Preserve `sharp` compression on `photoUrl`. |
| **3** | **Singer Profiles & Public Discovery** | `singerRoutes.js` (`GET /singers`, `GET /singers/:key`, `GET/PUT /singer/profile`) | `singerProfiles`, `users`, `userSettings`, `reviews` | Join `userSettings.photoUrl` and aggregate `reviews` rating in memory (no `GROUP BY` issues!). Preserve `sharp` compression on `photoUrl` & `coverUrl`. |
| **4** | **Services, Portfolio & Availability** | `singerRoutes.js` (`/singer/services*`, `/singer/portfolio*`, `/singer/availability*`) | `singerServices`, `singerPortfolio`, `singerAvailability` | Scope strictly to `req.auth.uid`; deterministic doc ID `${singerUid}_${eventDate}` prevents duplicate dates. |
| **5** | **Notifications & Favourites** | `notificationRoutes.js`, `notificationService.js`, `userRoutes.js` (`/favourites*`) | `notifications`, `userFavourites` | Move before Hiring Requests because booking & review flows trigger notifications. Use `dedupeKey` as doc ID to guarantee idempotency. |
| **6** | **Hiring Requests & Booking Lifecycle** | `hiringRequestRoutes.js`, `hiringRequestController.js`, `hiringRequestService.js` | `hiringRequests`, `singerAvailability`, `payments`, `notifications` | **Critical transaction:** `runTransaction` on `Pending -> Accepted` to prevent double-booking conflicts. Preserve `Accepted -> Completed` `Show Completed` notification. |
| **7** | **Reviews & Ratings** | `reviewRoutes.js` | `reviews`, `hiringRequests`, `notifications` | Doc ID `reviews/{hiringRequestId}` + `runTransaction` guarantees 1 review per `Completed` booking. |
| **8** | **Support Tickets & Messages** | `supportRoutes.js` | `supportTickets`, `supportTickets/{id}/messages` | Subcollection messages; preserve ownership checks (owner or `admin`). |
| **9** | **Payments & Admin Management** | `paymentRoutes.js`, `paymentService.js`, `adminRoutes.js`, `adminController.js`, `adminService.js` | `payments`, all collections | Depends on all prior stages. Admin approval updates both `singerProfiles.approvalStatus` and Firebase Auth Custom Claims. |

---

## Backward-Compatible Response Shapes
- All endpoints keep their existing JSON envelope (`{ ok: true, ... }` / `{ ok: false, error }`).
- Public singers keep returning `id`, `userId`, `name`, `stageName`, `photoUrl`, `avatar`, `image`, `coverUrl`, `rating`, `reviewCount`.
- Auth `/me` keeps returning `{ ok: true, user: { id, uid, name, email, role, accountStatus, approvalStatus, ... } }`.

## Per-Stage Rollback Strategy
- Each stage is implemented behind the existing Express route interface with `mysql2` still installed until **Phase 5**.
- If any stage fails verification, revert only that stage's route/service file while keeping Firestore data and TiDB Cloud untouched.

## Testing Requirements Per Stage
- Unit tests with mocked `firestoreService` + `firebaseAuth`.
- Smoke checks against local Express server (`http://localhost:5000`) verifying exact status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`) and response shapes.
- **No** mutation of production TiDB or existing backup JSON.
