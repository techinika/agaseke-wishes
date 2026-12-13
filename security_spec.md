# Security Specification — Agaseke Wishes

## 1. Data Invariants
1. Every card document in `cards/{cardId}` must have a 10–12 character unguessable ID matching the document ID, with `ownerUid` matching `request.auth.uid`.
2. Collection `list` queries on `cards` are strictly limited to the card owner (`ownerUid == request.auth.uid`) or a verified super admin (`isAdmin()`). Unauthenticated users can never enumerate cards.
3. On `create`, `viewCount` must be `0`, `status` must be `'ready'`, `flags.reported` and `flags.hidden` must be `false`, and `createdAt`/`updatedAt` must equal `request.time`.
4. Clients can never modify `ownerUid`, `id`, `createdAt`, `viewCount`, `firstViewedAt`, `lastViewedAt`, or `flags` via client updates (only `isAdmin()` can toggle `flags.hidden` or delete).
5. `users/{uid}` contains PII (`email`) and is readable only by the user (`request.auth.uid == uid`) or `isAdmin()`.
6. `admins/{uid}` is strictly read-only from client SDKs; no client can elevate privileges.
7. All text inputs (`toName` 1–60, `fromName` 1–60, `message` 1–600) are plain-text sanitized server-side and rendered safely via React text nodes (never `dangerouslySetInnerHTML`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated create**: `POST cards/ABCDEFGHJK23` with no auth -> DENIED.
2. **Unverified email create**: Authenticated user with `email_verified: false` creating a card -> DENIED.
3. **Identity spoofing**: User A creates card with `ownerUid: "userB"` -> DENIED.
4. **Shadow field injection**: User creates card with extra ghost field `isAdmin: true` -> DENIED (`hasOnly`).
5. **Counter tampering on create**: User creates card with `viewCount: 999` -> DENIED.
6. **Client viewCount inflation**: Owner updates card setting `viewCount: 50` -> DENIED (`viewCount == existing().viewCount`).
7. **Terminal state bypass**: Owner tries to edit message on a `status: 'deleted'` card -> DENIED.
8. **ID poisoning**: User creates card with 1.5KB junk document ID -> DENIED (`isValidCardId`).
9. **Collection enumeration**: Unauthenticated or non-owner runs `list` on `cards` without `ownerUid` filter -> DENIED.
10. **PII scrape**: User A runs `get` or `list` on `users/userB` -> DENIED.
11. **Self-assigned admin**: User A attempts to write `admins/userA` with `{ role: 'superadmin' }` -> DENIED.
12. **Email spoof admin check**: Unverified token claiming admin email accesses `cards` list -> DENIED (`email_verified == true`).
