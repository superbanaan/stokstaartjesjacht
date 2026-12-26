# Security Specification — Stokstaart Online Ranglijst

## 1. Data Invariants
1. Each document `/leaderboard/{entryId}` represents a single player's public best score and MUST have `entryId == request.auth.uid` and `incoming().uid == request.auth.uid`.
2. Zero PII: no `email`, `phone`, `address`, or private metadata may be stored in `/leaderboard`.
3. Only authenticated users with verified emails (`request.auth.token.email_verified == true`) may create, update, or delete their own entry.
4. `displayName` must be 2–24 characters matching `^[a-zA-Z0-9_\- \.]+$`.
5. `score` is an integer in `[0, 50000000]`, `highestLevel` is an integer in `[1, 110]`, `kills` is an integer in `[0, 100000]`.
6. `heroId` and `outfitId` must belong to the strict allowlists defined in `firebase-blueprint.json`.
7. `updatedAt` must strictly equal `request.time` on both `create` and `update`.
8. `allow list` enforces `resource.data.score is int && resource.data.score >= 0 && resource.data.highestLevel is int && resource.data.highestLevel >= 1 && request.query.limit <= 50`.
9. Strict key gates (`hasAll` + `hasOnly` on `create`, `affectedKeys().hasOnly(...)` on `update`) block all shadow fields.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Write**: `create /leaderboard/u1` with no auth -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: `create /leaderboard/u1` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing (doc ID mismatch)**: `u1` creates `/leaderboard/u2` with `uid: "u2"` -> `PERMISSION_DENIED`.
4. **Identity Spoofing (body uid mismatch)**: `u1` creates `/leaderboard/u1` with `uid: "u2"` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: `u1` adds `isAdmin: true` or `email: "a@b.com"` -> `PERMISSION_DENIED`.
6. **Negative / Overflow Score**: `score: -100` or `score: 99999999999` -> `PERMISSION_DENIED`.
7. **Invalid Level Bounds**: `highestLevel: 0` or `highestLevel: 999` -> `PERMISSION_DENIED`.
8. **Invalid Hero/Outfit Poisoning**: `heroId: "hacked_god"` or `outfitId: "<script>"` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: `updatedAt: new Date("2099-01-01")` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
10. **Long ID Poisoning**: `create /leaderboard/${"a".repeat(200)}` -> `PERMISSION_DENIED`.
11. **Cross-User Update/Delete**: `u1` updates or deletes `/leaderboard/u2` -> `PERMISSION_DENIED`.
12. **Unbounded Scraping Query**: `list /leaderboard` with `limit(500)` or no limit -> `PERMISSION_DENIED`.
