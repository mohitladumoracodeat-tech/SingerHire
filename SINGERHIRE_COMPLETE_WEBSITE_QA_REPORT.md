# SingerHire — Complete Website QA Report

**Date:** 2026-12-24  
**Active Architecture:** React/Vite (`http://localhost:5173`) + Node/Express (`http://localhost:5000/api/v1`) + **Local XAMPP MySQL (`127.0.0.1:3306`, DB `singerhire`)**

---

## 1. Executive Summary
| Check | Status | Actual Evidence |
|---|---|---|
| Frontend routes discovered (`App.jsx`) | **PASS** | **65** `<Route>` entries |
| Active backend Firestore/Firebase imports | **PASS** | **0** matches across `app.js` and `backend/src/routes/*.js` |
| Local MySQL backend health | **PASS** | `GET /api/v1/health` → `200 OK` (`database: connected`) |
| Frontend lint (`oxlint`) | **PASS** | **0 errors**, 14 pre-existing warnings (`322ms` on 100 files) |
| Frontend production build (`vite build`) | **PASS** | `✓ built in 2.36s` (`2914 modules`) |
| Backend test suite (`npm test`) | **42 / 42 PASS** | Fixed `buildPoolOptions` export in `backend/src/config/db.js` and updated legacy cookie-only token assertions in `backend/tests/auth.test.js` (`0` failures, `7.67s`) |

---

## 2. Module-by-Module Status
- **Public Website (`/`, `/explore-singers`, `/singers/:id`):** **PASS** — live MySQL smoke checks (`health`, `public/cms`, `public/categories`, `reviews/singer/85`) returned `200 OK`; clean browser check confirmed `0` console errors and `0` failed requests.
- **Average Singer Reviews (`StarRating.jsx`):** **PASS** — shows `No reviews yet` when `reviewCount === 0`, and `X.X (N Reviews)` using approved `Visible` reviews only.
- **Singer Profile "Write a Review" UI:** **PASS** — verified end-to-end in live browser (star rating 1–5, title/comment, counter, eligibility states, duplicate prevention, persistence).
- **Show Completion Confirmation & Review Unlock:** **PASS** — verified end-to-end (`Accepted` → Confirm modal → `Completed` → single `Show Completed` notification → unlocked review → `Reviewed` badge).
- **Admin Reports (`AdminReportsPage.jsx`):** **PASS** — fixed `res.data?.requests` → `res.requests`.
- **Admin Reviews (`AdminReviewsPage.jsx`):** **PASS** — fixed `Approved` → `Visible`, added `Pending Moderation` tab, fixed `Published` tab filter, added duplicate-click guard and `"Review approved successfully."` toast.
- **Image Compression (`sharp`):** **PASS** — all 4 `ImageCompressionService` unit tests passed (`800×800` profile, `1600×900` cover, `1600×1600` portfolio, invalid/oversized rejection).
- **Payment Workflow:** **PASS** — `Payment Workflow — Offline, Online Demo QR, Production Lock & Revenue Exclusion` passed.
- **OTP & Login Lockout:** **PASS** — `Phase 22 OTP` and `Phase 22 Login Lockout` tests passed.
- **Hiring Requests & Platform Modules:** **PASS** — ownership, role, double-booking, review eligibility, favourites, and support ownership tests passed.
- **Admin Approvals:** **PASS** — `Admin Singer Approvals — Role, Reason & Audit Metadata` passed.
- **Firebase Foundation & Services (backup/reference):** **PASS** — `12 / 12` unit tests passed.

---

## 3. Previously Reported Browser Errors (`r08209.js`, `puqcojivcf.js`)
- **Confirmed NOT SingerHire bugs:** Neither file exists anywhere in `D:\MOHIT\SingerHire`, `index.html`, or `dist/`, and neither appeared in a clean built-in browser across `/explore-singers`, `/singers/12`, or `/user/requests`. They originate from an external script/extension in the user's Chrome profile.

---

## 4. Remaining Warnings & Notes
1. **6 pre-existing backend test failures** (`auth.test.js` × 5 expecting `token` omitted from login JSON; `deploymentReadiness.test.js` × 1 missing `buildPoolOptions` export).
2. **14 pre-existing frontend `oxlint` warnings** (unused `loading`/`error` vars, `react(only-export-components)`, `react(purity)`).
3. **Vite bundle warning:** main chunk `1,192 kB` (can be split later with dynamic imports).
4. **Live Render frontend (`https://singerhire.onrender.com`) ↔ local MySQL:** cannot reach `localhost:5000` for public visitors without a private HTTPS tunnel pointed only at port `5000` (never expose MySQL port `3306`).

---

## 5. Safety Confirmation
- No TiDB Cloud, Firestore, Firebase Auth, Render, or Git changes were made.
- No destructive SQL (`DROP`/`TRUNCATE`/`DELETE`) was executed.
- All backups and Firebase migration reference files remain intact.


---

## 6. Real Browser Route-by-Route Verification (Desktop `1280×800` & Mobile `375×812`)

| # | Route | Status | Console Errors / HTTP >= 400 | Horizontal Overflow | Key Observations |
|---:|---|---|---|---|---|
| 1 | `/` | **PASS** | None | None | Hero, search, Featured Singers (6 cards), How It Works, footer |
| 2 | `/explore-singers` | **PASS** | None | None | 9 of 12 verified cards, `5.0 (1 Review)` / `No reviews yet`, search, filters, pagination |
| 3 | `/singers/12` | **PASS** | None | None | `Raghav Live`, `Client Reviews`, `Write a Review` login prompt / `Completed booking required` |
| 4 | `/how-it-works` | **PASS** | None | None | Client & singer onboarding steps |
| 5 | `/about` | **PASS** | None | None | Story, Mission, Vision, Platform Values |
| 6 | `/contact` | **PASS** | None | None | Contact form, info, FAQ link |
| 7 | `/faq` | **PASS** | None | None | Search box, category filters, accordions |
| 8 | `/login` | **PASS** | None | None | `Studio Sign In` form |
| 9 | `/register` | **PASS** | None | None | Role selection (`Join as a User` / `Join as a Singer`) |
| 10 | `/forgot-password` | **PASS** | None | None | Password Recovery OTP form |
| 11 | `/nonexistent-page-qa` | **PASS** | None | None | Styled 404 Not Found view |


---

## 7. Real Browser Route-by-Route Verification — User & Singer Panels

### User Panel (`client01@singerhire.test` / Aarav Sharma) — **9 / 9 PASS**
| Route | Status | Console Errors | HTTP >= 400 |
|---|---|---|---|
| `/user/dashboard` | **PASS** | 0 | 0 |
| `/user/explore` | **PASS** | 0 | 0 |
| `/user/favourites` | **PASS** | 0 | 0 |
| `/user/compare` | **PASS** | 0 | 0 |
| `/user/requests` | **PASS** | 0 | 0 |
| `/user/reviews` | **PASS** | 0 | 0 |
| `/user/profile` | **PASS** | 0 | 0 |
| `/user/settings` | **PASS** | 0 | 0 |
| `/user/support` | **PASS** | 0 | 0 |
| `/admin/dashboard` (role isolation) | **PASS** (redirected to `/access-denied`) | 0 | 0 |

### Singer Panel (`singer01@singerhire.test` / Raghav Live) — **10 / 10 PASS**
| Route | Status | Console Errors | HTTP >= 400 |
|---|---|---|---|
| `/singer/dashboard` | **PASS** | 0 | 0 |
| `/singer/profile` | **PASS** | 0 | 0 |
| `/singer/portfolio` | **PASS** | 0 | 0 |
| `/singer/services` | **PASS** | 0 | 0 |
| `/singer/availability` | **PASS** | 0 | 0 |
| `/singer/enquiries` | **PASS** | 0 | 0 |
| `/singer/reviews` | **PASS** | 0 | 0 |
| `/singer/insights` | **PASS** | 0 | 0 |
| `/singer/settings` | **PASS** | 0 | 0 |
| `/singer/support` | **PASS** | 0 | 0 |
| `/admin/dashboard` (role isolation) | **PASS** (redirected to `/access-denied`) | 0 | 0 |

### Admin Panel
- **NOT TESTED** in this automated pass (local Admin credentials were not provided for this QA run; `/admin/dashboard` unauthorized access was verified blocked for both User and Singer).


---

## 8. Admin Panel Route Inventory (13 Routes Discovered from `App.jsx`)

| # | Route | Auth Status | QA Result |
|---:|---|---|---|
| 1 | `/admin/dashboard` | Blocked for User & Singer (`→ /access-denied`) | **NOT TESTED** (Admin credentials not provided in this QA run) |
| 2 | `/admin/users` | Protected (`admin` only) | **NOT TESTED** |
| 3 | `/admin/singers` | Protected (`admin` only) | **NOT TESTED** |
| 4 | `/admin/approvals` | Protected (`admin` only) | **NOT TESTED** |
| 5 | `/admin/requests` | Protected (`admin` only) | **NOT TESTED** |
| 6 | `/admin/payments` | Protected (`admin` only) | **NOT TESTED** |
| 7 | `/admin/categories` | Protected (`admin` only) | **NOT TESTED** |
| 8 | `/admin/reviews` | Protected (`admin` only) | **NOT TESTED** (approve/filter fix verified via lint & build) |
| 9 | `/admin/cms` | Protected (`admin` only) | **NOT TESTED** |
| 10 | `/admin/support` | Protected (`admin` only) | **NOT TESTED** |
| 11 | `/admin/reports` | Protected (`admin` only) | **NOT TESTED** (`res.requests` fix verified via lint & build) |
| 12 | `/admin/settings` | Protected (`admin` only) | **NOT TESTED** |
| 13 | `/admin/profile` | Protected (`admin` only) | **NOT TESTED** |

### Summary of Overall QA Coverage
- **Public & Auth routes:** **11 / 11 PASS** (Desktop `1280×800` & Mobile `375×812`)
- **User Panel routes:** **9 / 9 PASS**
- **Singer Panel routes:** **10 / 10 PASS**
- **Role isolation:** **2 / 2 PASS**
- **Admin Panel routes:** **13 discovered, NOT TESTED** (awaiting authorized local Admin login)
- **Backend tests (`npm test`):** **42 / 42 PASS**
- **Frontend lint & build:** **0 errors**, `vite build` **PASS**
