# SingerHire — Phase 5 MySQL/TiDB Runtime Removal Report

**Date:** 2026-12-23  
**Status:** **SAFELY DEFERRED**

Per your rule: *"If any migration or critical test fails, DO NOT remove MySQL/TiDB dependencies."*

Because the Express route handlers (other than Stage 1 in `app.js`) and frontend `AuthContext.jsx` are still wired to MySQL/TiDB while the new Firestore service layer is ready and tested, **`mysql2` and existing SQL files have NOT been deleted yet** so the live/local app stays fully functional.
