# SingerHire — Firebase + Render Final Deployment Readiness

## Frontend Render Env Vars
- `VITE_API_URL=https://singerhire-backend.onrender.com/api/v1`
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID=singerhire`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`

## Backend Render Env Vars (Server-Side Only)
- `FIREBASE_PROJECT_ID=singerhire`
- `FIREBASE_SERVICE_ACCOUNT_JSON=<single-line JSON, NEVER commit>`

## Manual Pre-Cutover Actions
1. Confirm **Email/Password** provider is **Enabled** in Firebase Console.
2. Deploy `firestore.rules` and `firestore.indexes.json` to project `singerhire`.
3. Do **not** deploy or remove `mysql2` until the remaining route handlers are switched to the new `firebase*Service.js` modules and cross-role browser QA passes.
