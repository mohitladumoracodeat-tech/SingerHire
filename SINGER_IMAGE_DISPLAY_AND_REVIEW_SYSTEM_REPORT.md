# SINGER IMAGE DISPLAY SYNCHRONIZATION & REVIEW SYSTEM REPORT

**Date:** 2026-12-23  
**Environment:** Local development only (`127.0.0.1:3306`, `singerhire`). TiDB Cloud, Render, and Git untouched.

---

## PART 1 — Singer Image Display Synchronization

### Root Cause Found
- `GET /api/v1/singers` and `GET /api/v1/singers/:singerKey` in [singerRoutes.js](file:///d:/MOHIT/SingerHire/backend/src/routes/singerRoutes.js) did **not** `LEFT JOIN user_settings` for `photo_url` and did **not** select `sp.cover_url`.
- `normalizePublicSinger()` in [singerMapper.js](file:///d:/MOHIT/SingerHire/frontend/src/utils/singerMapper.js) did **not** map `photoUrl` or `coverUrl` / `coverImage`.
- As a result, Home, Explore Singers, Singer Profile, User Dashboard, Favourites, and Compare all received empty image fields and fell back to placeholder icons even when singers had real uploaded WebP images in MySQL.

### Fixes Applied
1. **[singerRoutes.js](file:///d:/MOHIT/SingerHire/backend/src/routes/singerRoutes.js):**
   - `GET /api/v1/singers`: Added `LEFT JOIN user_settings us ON us.user_id = u.id`, selected `us.photo_url` and `sp.cover_url`, and returned `photoUrl`, `avatar`, `image`, and `coverUrl`.
   - `GET /api/v1/singers/:singerKey`: Added `LEFT JOIN user_settings us ON us.user_id = u.id`, selected `us.photo_url` and `sp.cover_url`, and returned `photoUrl`, `avatar`, `image`, `coverUrl`, and `coverImage`.
   - Public reviews query on `GET /api/v1/singers/:singerKey`: Added `LEFT JOIN user_settings rus ON rus.user_id = u.id` to return `reviewerPhotoUrl` for each review (without exposing email or phone).
2. **[singerMapper.js](file:///d:/MOHIT/SingerHire/frontend/src/utils/singerMapper.js):**
   - Mapped `photoUrl`, `avatar`, `image`, `coverUrl`, and `coverImage` consistently so every `SingerCard`, `SingerProfilePage`, and `UserComparePage` renders the singer's real profile photo for avatars/cards and `coverUrl` strictly for cover banners.

---

## PART 2 — Singer Review System Audit

Existing review system reused (no duplicate tables or APIs created):
- **Backend (`backend/src/routes/reviewRoutes.js` & `reviews` table):**
  - Enforces **completed booking eligibility** on `POST /api/v1/reviews`.
  - Enforces **ownership** (authenticated `req.auth.user.id`) and **duplicate prevention** (`UNIQUE KEY uq_review_booking`).
  - Public Singer Profile (`GET /api/v1/singers/:singerKey`) returns only `moderation_status = 'Visible'` reviews plus live `avgRating` and `reviewCount` (now with `reviewerPhotoUrl`).
  - No private reviewer fields (email/phone) are exposed publicly.
- **Frontend Pages (already integrated):**
  - Public Singer Profile (`/singers/:id`)
  - User My Reviews (`/user/reviews`)
  - Singer Reviews Received (`/singer/reviews`)
  - Admin Reviews Moderation (`/admin/reviews`)

---

## PART 3 — Build & Verification

- **Frontend `npm run lint` (`oxlint`):** **0 errors** (14 pre-existing warnings).
- **Frontend `npm run build` (`vite build`):** **`PASS`** (`7.42s`, `dist/assets/index-uYsum1xR.js`).
- **Live Image Sync API + MySQL Test (`verify_images_and_reviews_live.mjs`):** **`PASS`** — Uploaded JPEG `photoUrl` & `coverUrl` compressed to WebP via Sharp, stored in MySQL, and returned identically on both `GET /api/v1/singers` (`photoUrl`, `avatar`, `coverUrl`) and `GET /api/v1/singers/:id` (`photoUrl`, `coverUrl`, `coverImage`).
- **Live Review System API + MySQL Test (`verify_images_and_reviews_live.mjs`):** **`PASS`** — Completed booking created (`client01` → `singer01`), unauthenticated (`401`) and wrong-user (`403`) blocked, valid 5-star review created (`201`), duplicate review blocked (`400/409`), visible in `GET /reviews/my`, `GET /reviews/singer/:id` (with `avgRating > 0`), and `GET /singers/:id` (with `reviewerPhotoUrl` present, **no `email` or `mobile` exposed**).
- **Cleanup:** Temporary QA booking/review/payment removed; `singer01` original images restored cleanly.
- **TiDB Cloud / Render / Git:** Completely untouched.


---

## Real-Browser Verification: Singer Profile "Write a Review" UI

**Date:** 2026-12-23  
**Environment:** Local (`http://localhost:5173`, `http://localhost:5000`, MySQL `127.0.0.1:3306/singerhire`)  
**Temporary QA Data:** Booking `SH-QA-REV-001` (ID `3`, `client01@singerhire.test` → `singer01@singerhire.test` / Raghav Live) and Review ID `2` — **both verified in MySQL and cleanly deleted afterward**.

| # | Test Case | Status | Evidence |
|---|-----------|--------|----------|
| 1 | Logged-out user on `/singers/12` | **PASS** | "Write a Review" visible with login prompt and **Log In to Review** button (`/login`). |
| 2 | Eligible user login (`client01@singerhire.test`) | **PASS** | Redirected to `/user/dashboard`. |
| 3 | Open singer01 profile (`/singers/12`) | **PASS** | "Write a Review" displayed active form for booking `SH-QA-REV-001`. |
| 4 | Star rating clicks (1 → 5) | **PASS** | Sequential clicks updated label (`1 out of 5` … `5 out of 5`), `aria-checked`, and gold highlight. |
| 5 | Enter title & comment | **PASS** | Entered title `"Amazing Live Performance"` and 94-char comment; counter updated `0/1000` → `94/1000`. |
| 6 | Submit review & Client Reviews display | **PASS** | Toast and inline success confirmation appeared. Review rendered under **Client Reviews** (`5.0`, `Based on 1 review`, `Aarav Sharma`, `2026-12-23`, comment). |
| 7 | Refresh & duplicate prevention | **PASS** | After reload, "Write a Review" showed `"You have already reviewed your completed booking with this singer."` (0 forms) and review persisted under **Client Reviews**. |
| 8 | User Panel → My Reviews (`/user/reviews`) | **PASS** | Displayed under `Submitted Reviews (1)` (`Raghav Live`, `5.0`, comment). |
| 9 | Singer Panel → Reviews Received (`/singer/reviews`) & `/singers/12` | **PASS** | `/singer/reviews` showed `5.0 out of 5 (1 reviews)` with `Aarav Sharma`. `/singers/12` showed `"Singer accounts cannot submit reviews on singer profiles."` |
| 10 | Ineligible user (`client02@singerhire.test`) on `/singers/12` | **PASS** | Showed `"Completed booking required"` notice. |
| 11 | Console errors & failed API requests | **PASS** | 0 console errors and 0 failed API requests (`status >= 400`). |
| 12 | Optional Review Title persistence | **NOT PERSISTED** | The `reviews` table currently has no `title` column (`id, hiring_request_id, user_id, singer_user_id, singer_key, rating, comment, moderation_status, moderation_reason, moderated_by, moderated_at, created_at`). Title is accepted by the UI input but not stored or returned by the current backend/DB schema. |

### MySQL Cleanup Verification
- Deleted QA review row (`deletedReviews: 1`) and QA hiring request `SH-QA-REV-001` (`deletedHiringRequests: 1`).
- Final row counts restored to `reviews: 0`, `hiring_requests: 1`.
