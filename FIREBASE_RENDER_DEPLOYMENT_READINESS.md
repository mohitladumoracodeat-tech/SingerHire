# SingerHire — Firebase + Render Deployment Readiness

## Frontend Render Environment Variables (Safe for Client Build)
- `VITE_API_URL=https://singerhire-backend.onrender.com/api/v1`
- `VITE_FIREBASE_API_KEY=<from Firebase Console>`
- `VITE_FIREBASE_AUTH_DOMAIN=<from Firebase Console>`
- `VITE_FIREBASE_PROJECT_ID=singerhire`
- `VITE_FIREBASE_STORAGE_BUCKET=<from Firebase Console>`
- `VITE_FIREBASE_MESSAGING_SENDER_ID=<from Firebase Console>`
- `VITE_FIREBASE_APP_ID=<from Firebase Console>`

## Backend Render Environment Variables (Server-Side ONLY)
- `FIREBASE_PROJECT_ID=singerhire`
- `FIREBASE_SERVICE_ACCOUNT_JSON=<single-line service account JSON — NEVER commit or expose>`
- *(Optional until Phase 5 removal is complete)* existing `DB_*` variables.

## Manual Actions Required Before Production Cutover
1. Confirm **Email/Password** provider is **Enabled** in **Firebase Console → Authentication → Sign-in method**.
2. Deploy `firestore.rules` and `firestore.indexes.json` to Firebase project `singerhire`.
3. Complete the route-by-route backend cutover to `firestoreService` + `firebaseAuth` and run full User/Singer/Admin QA before removing `mysql2`.
4. **Never** commit `.env` or `backend/firebase-service-account.json`.
