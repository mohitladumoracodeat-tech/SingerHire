# SingerHire — Firebase Authentication Migration Strategy

## 1. Current TiDB Users Summary
- **Total users:** `28`
- **Roles:** `admin`: 1, `user`: 14, `singer`: 13
- **Password hash prefixes detected:** `$2b$12$` and `$2b$10$` (standard `bcrypt` hashes — no plaintext passwords stored).

## 2. Password Migration Options
Firebase Admin SDK `auth.importUsers()` natively supports **`BCRYPT`** hash imports!
- **Recommended Strategy (Zero Forced Reset):**
  - Import all 28 users using `admin.auth().importUsers(records, { hash: { algorithm: 'BCRYPT' } })` with each user's existing `bcrypt` hash buffer.
  - Users can **continue logging in with their existing passwords** immediately after cutover.
  - Set `uid: 'sh_' + legacyId` (deterministic mapping from TiDB `users.id` → Firebase Auth `uid`) so every foreign key (`userUid`, `singerUid`, `recipientUid`) maps 1:1 with zero drift.
- **Fallback Strategy (if any hash fails import):**
  - Create the user without password and send a Firebase Auth password reset link via `sendPasswordResetEmail()`.

## 3. Custom Claims & Role Enforcement
After importing users, set custom claims on every Firebase Auth account:
```json
{
  "role": "admin | singer | user",
  "legacyId": 1,
  "accountStatus": "Active | Suspended",
  "approvalStatus": "Approved | Pending Review | Rejected"
}
```
- Backend middleware verifies `Authorization: Bearer <Firebase ID Token>` using `getFirebaseAuth().verifyIdToken(idToken, true)` (checks revocation too).
- Frontend uses `firebase/auth` (`signInWithEmailAndPassword`, `createUserWithEmailAndPassword`, `sendPasswordResetEmail`, `signOut`, `onIdTokenChanged`).

## 4. Legacy Auth Tables Retired
- `password_reset_otps` (6 rows): replaced by Firebase Auth password reset.
- `revoked_tokens` (32 rows): replaced by `getFirebaseAuth().revokeRefreshTokens(uid)`.

## 5. Manual Console Prerequisite
- Confirm **Email/Password** sign-in provider is **Enabled** in **Firebase Console → Authentication → Sign-in method**.
