# SingerHire — Firebase Final Render Deployment Readiness

## Frontend Render Environment Variables
- `VITE_API_URL=https://singerhire-backend.onrender.com/api/v1`
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID=singerhire`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`

## Backend Render Environment Variables
- `FIREBASE_PROJECT_ID=singerhire`
- `FIREBASE_SERVICE_ACCOUNT_JSON=<single-line service account JSON — NEVER commit>`

## Manual Pre-Cutover Checklist
1. Confirm **Email/Password** provider is **Enabled** in Firebase Console.
2. Deploy `firestore.rules` and `firestore.indexes.json` to project `singerhire`.
3. Do **not** deploy or push Git until final Express route-handler swap & live cross-role Firebase browser QA pass.
