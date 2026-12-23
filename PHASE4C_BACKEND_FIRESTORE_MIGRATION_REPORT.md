# SingerHire — Phase 4C Backend Firestore Migration Report

**Date:** 2026-12-23  
**Project:** `singerhire`

## Completed
- **Firebase Admin SDK foundation:** `backend/src/config/firebaseAdmin.js` (modular `firebase-admin/app`, `firebase-admin/firestore`, `firebase-admin/auth`).
- **Firebase Auth middleware:** `backend/src/middleware/firebaseAuth.js` (`verifyIdToken(token, true)`, role/status/approval checks).
- **Firestore service layer:** `backend/src/services/firestoreService.js` (all 15 collections, CRUD, query, batch, transaction, legacy UID mapping).
- **Security Rules & Composite Indexes:** `firestore.rules` and `firestore.indexes.json` created (deny-by-default for direct client writes; 9 composite indexes).
- **Unit tests:** `backend/tests/firebaseFoundation.test.js` — **6 / 6 PASS**.
- **Image compression:** `backend/src/services/imageCompressionService.js` (`sharp` WebP) preserved untouched.

## Pending Route-Level Cutover
- Replacing individual `pool.query(...)` calls across `adminRoutes.js`, `authRoutes.js`, `hiringRequestRoutes.js`, `notificationRoutes.js`, `paymentRoutes.js`, `reviewRoutes.js`, `singerRoutes.js`, `supportRoutes.js`, `userRoutes.js`, and `src/app.js` with `firestoreService` calls is **staged next** so the running application is never broken mid-cutover.
