# Agaseke Festive Wishes (`wishes.agaseke.me`)

Free, mobile-first 3D greeting cards made by **Agaseke for Creators** (Kigali, Rwanda). Create a card in seconds as a guest, preview the 3D envelope locally, sign in with Google to get an unguessable shareable link for WhatsApp or email, and track when it is opened.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Review `.env.example` and configure environment variables as needed (`APP_URL`, `SUPERADMIN_EMAILS`).
3. Start the Express + Vite server on port `3000`:
   ```bash
   npm run dev
   ```
4. Run tests and type checks:
   ```bash
   npm test
   npm run lint
   ```

## Production Build & Run

```bash
npm run build
npm start
```

## Firebase & `wishes.agaseke.me` Setup

1. **Authorized Domains**: In Firebase Console -> Authentication -> Settings -> Authorized domains, add `wishes.agaseke.me` (and your staging/Cloud Run domain).
2. **Firestore Rules & Indexes**: Deploy `firestore.rules` and `firestore.indexes.json`:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
3. **DNS Mapping (`wishes.agaseke.me`)**: Point a `CNAME` record for `wishes` to your hosting/Cloud Run custom domain target and verify TLS provisioning.
4. **Granting Super Admin Custom Claim**:
   ```bash
   GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json npx tsx scripts/grant-superadmin.ts you@example.com
   ```
   The user should sign out and back in so the refreshed ID token includes `role: "superadmin"`.

## Key Files
- `server.ts` — Express server, dynamic `/c/:cardId` OG tag injection, `/api/og/:cardId.png`, rate limits, bot-filtered open tracking
- `src/templates/` — 12 curated greeting card templates and inline SVG artwork
- `src/components/EnvelopeCardExperience.tsx` — 3D envelope flap, cover hinge, word-by-word reveal, 3D tilt, and reduced-motion fallback
- `src/pages/` — Home, Editor, My Cards, Public Card, Privacy, and Super Admin dashboard
- `firestore.rules` & `firebase-blueprint.json` — Hardened security rules and schema blueprint
