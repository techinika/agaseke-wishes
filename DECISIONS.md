# Architecture & Product Decisions (`DECISIONS.md`)

1. **Runtime Stack (Express + Vite + React 19 + TypeScript)**
   - The project workspace runs on Express 4 (`tsx server.ts`) serving Vite middleware in development and `dist/` in production on port 3000.
   - Express handles dynamic per-card `<title>`, `noindex`, and Open Graph `<meta>` injection on `/c/:cardId`, generates 1200x630 PNG preview images via `@resvg/resvg-js` (`/api/og/:cardId.png`), verifies Firebase ID tokens via Google JWKS (`jose`), enforces rate limits and text sanitization, and stores bot-filtered view telemetry & admin audit logs.

2. **Naming Isolation ("Festive")**
   - The seasonal word `"Festive"` is stored strictly in `src/config/app.ts` (`APP_CONFIG.appName`) and rendered on the home hero headline. Zero routes, collection names, database fields, or code identifiers contain `"festive"`, enabling instant seasonal renaming later.

3. **Firebase Starter Tier Compatibility**
   - Client SDK writes authenticated user cards to `cards/{cardId}` and `users/{uid}` after server-side validation (`/api/cards/validate`), guarded by hardened `firestore.rules` (enforcing verified Google accounts, `ownerUid == request.auth.uid`, strict schema keys, and immutable counters).
   - Server-side public card reads (`/c/:cardId` OG injection & `/api/cards/:cardId/public`) read via the Firestore REST API using single-document `get` (while `allow list` denies unauthenticated enumeration), avoiding `firebase-admin` IAM failures on Google-hosted Starter Tier projects.
   - Unauthenticated recipient open counts, bot filtering, rate limits, abuse reports, and `adminAudit` entries are persisted on the Express server (`.data/telemetry.json`) and merged into owner and super-admin views, guaranteeing clients can never inflate `viewCount`.

4. **Typography & 3D Performance**
   - Self-contained CSS 3D transforms (`perspective`, `preserve-3d`, `rotateX`, `rotateY`) and a capped 28-particle `<canvas>` (`ParticleCanvas.tsx`, paused when hidden and disabled under `prefers-reduced-motion`) keep public card JS compact and target 60 fps on mid-range Android devices without Three.js.
   - Uses 3 Google Font families (`Great Vibes`, `Playfair Display`, `Plus Jakarta Sans`) with `tabular-nums` for dashboards.

5. **No Payments Inside Cards**
   - `FEATURE_CARD_GIFTS=false` is defined as an unwired configuration constant in `src/config/app.ts` and `.env.example`. No payment, wallet, or MoMo UI exists inside cards. Outbound links to `agaseke.me` include `?utm_source=wishes&utm_medium=card&utm_campaign=2026-season`.
