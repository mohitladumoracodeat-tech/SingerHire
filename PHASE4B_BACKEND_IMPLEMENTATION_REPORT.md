# SingerHire — Phase 4B Backend Firebase Foundation Report

**Date:** 2026-12-23  
**Mode:** Foundation Only (existing MySQL/TiDB routes, `mysql2`, `imageCompressionService.js`, and frontend untouched)

## Files Created
1. [`backend/src/middleware/firebaseAuth.js`](file:///d:/MOHIT/SingerHire/backend/src/middleware/firebaseAuth.js)
   - `authenticateFirebase`: verifies `Authorization: Bearer <idToken>` via `verifyIdToken(token, true)`, extracts `uid`, `email`, and Custom Claims (`role`, `legacyId`, `accountStatus`, `approvalStatus`), rejects missing/invalid/expired/revoked tokens with `401`, rejects missing/invalid roles with `403`, never trusts request body roles.
   - `requireActiveAccount`: blocks non-`Active` accounts (`403`).
   - `authorizeRoles(...roles)`: enforces role whitelist (`403`).
   - `authorizeApprovedSinger`: enforces `role === 'singer'` and `approvalStatus === 'Approved'` (`403`).
2. [`backend/src/services/firestoreService.js`](file:///d:/MOHIT/SingerHire/backend/src/services/firestoreService.js)
   - Exports `COLLECTIONS` (all approved collections), `legacyIdToUid`, `uidToLegacyId`, and `createFirestoreService` (`getCollection`, `docExists`, `getDoc`, `setDoc`, `updateDoc`, `deleteDoc`, `queryDocs`, `runBatch`, `runTransaction`).
3. [`backend/tests/firebaseFoundation.test.js`](file:///d:/MOHIT/SingerHire/backend/tests/firebaseFoundation.test.js)
   - 6 mocked unit tests covering auth token states, role checks, disabled accounts, unapproved singers, legacy UID helpers, and Firestore error handling.

## Test Results
- `node --test tests/firebaseFoundation.test.js` → **6 / 6 PASS** (`0` failures, `2.4s`).

## Compatibility Confirmation
- Existing MySQL/TiDB routes and `mysql2` remain operational and untouched.
- `imageCompressionService.js` remains untouched.
- No Firestore documents or Firebase Auth users were modified.
- No frontend, Git, or Render changes were made.
