# SingerHire — Firestore Database Architecture Design

**Status:** Phase 2 Design & Analysis Only (no Firestore writes performed)  
**Source of Truth:** `D:\MOHIT\SingerHire_Backups\tidb_2026-12-23T10-12-49\tidb_full_backup.json` (17 tables, 229 rows)  
**Firebase Project:** `singerhire` (Cloud Firestore + Firebase Authentication; no Firebase Storage / no Cloudinary)

---

## 1. Firestore Collections (15 Collections)

All 17 TiDB tables map cleanly to **15 Firestore collections** (2 auth-legacy tables — `password_reset_otps` and `revoked_tokens` — are retired because Firebase Authentication manages password resets and token revocation natively).

| Collection | Document ID Strategy | Source TiDB Table | Rows |
|---|---|---|---|
| `users` | Firebase Auth `uid` (with `legacyId` field for TiDB `id` lookup) | `users` | 28 |
| `userSettings` | Same `uid` as `users` doc | `user_settings` | 2 |
| `singerProfiles` | Same `uid` as `users` doc | `singer_profiles` | 13 |
| `singerServices` | String of TiDB `id` (new: auto-ID) | `singer_services` | 11 |
| `singerPortfolio` | String of TiDB `id` (new: auto-ID) | `singer_portfolio` | 10 |
| `singerAvailability` | `${singerUid}_${eventDate}` (prevents duplicate dates) | `singer_availability` | 10 |
| `hiringRequests` | String of TiDB `id` (new: auto-ID) | `hiring_requests` | 18 |
| `payments` | String of TiDB `id` (new: auto-ID) | `payments` | 2 |
| `reviews` | String of `hiringRequestId` (guarantees 1 review per booking) | `reviews` | 10 |
| `notifications` | `dedupeKey` if present, else string of TiDB `id` | `notifications` | 34 |
| `userFavourites` | `${userUid}_${singerKey}` (prevents duplicate favourites) | `user_favourites` | 22 |
| `supportTickets` | String of TiDB `id` (new: auto-ID) | `support_tickets` | 10 |
| `supportTicketMessages` | Subcollection `supportTickets/{ticketId}/messages/{msgId}` | `support_ticket_messages` | 10 |
| `categories` | String of TiDB `id` (new: auto-ID) | `categories` | 10 |
| `platformSettings` | `setting_key` (e.g. `cms`) | `platform_settings` | 1 |

---

## 2. Critical Finding: 1 MiB Document Size Limit
- One row in `user_settings` has a `photo_url` base64 string of **1,031,767 bytes (~98% of Firestore's 1 MiB limit)**.
- **Mitigation (no Storage / no Cloudinary):**
  - Re-compress oversized base64 images via existing `sharp` (`profile`: 800×800 WebP, `cover`: 1600×900 WebP, `portfolio`: 1600×1600 WebP) before saving to Firestore, which brings typical sizes down to **30–80 KB**.
  - Reject any compressed image exceeding **700 KB** so documents stay safely under the 1 MiB limit.
  - Keep `photoUrl` in `userSettings` and `coverUrl` in `singerProfiles` (never merged into a single document).

---

## 3. Role-Based Access Control (RBAC)
Roles stored as both **Firebase Auth Custom Claims** (`{ role, approvalStatus, accountStatus }`) and on `users/{uid}`:
- **`admin`**: Full access via backend Admin SDK; read/moderate all collections.
- **`singer`**: Read/write own `singerProfiles`, `singerServices`, `singerPortfolio`, `singerAvailability`; read/update own `hiringRequests` (`Pending` → `Accepted`/`Rejected`, `Accepted` → `Completed`).
- **`user`**: Read public approved `singerProfiles`; read/write own `userSettings`, `userFavourites`, `hiringRequests`; create `reviews` only for own `Completed` booking.
- **Security model**: All privileged writes go through the Express backend with **Firebase Admin SDK** + `verifyIdToken`. Firestore client Security Rules stay locked down (deny-by-default).

---

## 4. Required Composite Indexes
1. `singerProfiles`: `(approvalStatus ASC, createdAt DESC)`
2. `hiringRequests`: `(userUid ASC, createdAt DESC)`
3. `hiringRequests`: `(singerUid ASC, createdAt DESC)`
4. `hiringRequests`: `(singerUid ASC, eventDate ASC, status ASC)` (double-booking conflict check)
5. `reviews`: `(singerUid ASC, moderationStatus ASC, createdAt DESC)`
6. `reviews`: `(userUid ASC, createdAt DESC)`
7. `notifications`: `(recipientUid ASC, createdAt DESC)`
8. `supportTickets`: `(userUid ASC, createdAt DESC)`
9. `categories`: `(active ASC, type ASC, name ASC)`

---

## 5. Transactions & Batching
- **Show acceptance (`Pending` → `Accepted`)**: Firestore `runTransaction` to check `singerAvailability` (`Blocked`) + existing `Accepted` booking on the same `eventDate` atomically.
- **Review creation**: Firestore `runTransaction` using document ID `reviews/{hiringRequestId}` so duplicate reviews are impossible even under concurrent requests.
- **Migration writes**: Firestore batched writes (`<= 500` ops per batch, idempotent `set(..., { merge: false })`).
