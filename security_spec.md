# Security Specification — Ahorro compartido (Nubia y David)

## 1. Data Invariants
1. **Default-Deny Baseline:** Every path not explicitly matched is denied for both reads and writes.
2. **Verified Identity:** Every write operation (`create`, `update`, `delete`) requires an authenticated user with `request.auth.token.email_verified == true`.
3. **Goal Ownership & Membership:**
   - A `Goal` can only be created with `ownerId == request.auth.uid`, `memberUids == [request.auth.uid]`, and server timestamps `createdAt == request.time`, `updatedAt == request.time`.
   - `ownerId` and `createdAt` are strictly immutable after creation.
   - Only members (`request.auth.uid in memberUids`) can read a goal, update its `title`/`targetAmount`, or read/create/delete entries in its subcollection.
   - A user whose verified email is in `invitedEmails` can read that goal and perform a single `joinGoal` update that only appends their own `request.auth.uid` to `memberUids`.
   - Only the `ownerId` can update `invitedEmails` (bounded to max 10 lowercase strings) or delete the goal.
4. **Master Gate on Entries:**
   - An entry under `/goals/{goalId}/entries/{entryId}` cannot exist or be read unless the parent `/goals/{goalId}` exists and `request.auth.uid in get(parent).data.memberUids`.
   - On creation, `createdBy` must equal `request.auth.uid` and `createdAt` must equal `request.time`.
   - `person` must be strictly `'Nubia'` or `'David'`, `description` must be 1–80 chars, and `amount` must be a number `> 0` and `<= 1000000000000`.
   - Entries are immutable after creation (only `create` and `delete` by goal members are permitted; no `update`).
5. **Bounded Sizes & Strict Keys:**
   - Document IDs (`goalId`, `entryId`) must match `^[a-zA-Z0-9_\-]+$` and be 1–128 chars.
   - `hasAll` + `hasOnly` reject any unexpected shadow fields on create; `affectedKeys().hasOnly(...)` restricts every update action branch.

## 2. The "Dirty Dozen" Payloads
1. **Unauthenticated Goal Read:** Anonymous client attempts `get /goals/goal-1` -> `PERMISSION_DENIED`.
2. **Unverified Email Write:** Authenticated user with `email_verified: false` creates `/goals/goal-2` -> `PERMISSION_DENIED`.
3. **Owner Spoofing on Create:** User `alice` creates `/goals/goal-3` with `ownerId: "bob"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Goal:** User creates `/goals/goal-4` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Client Timestamp Forgery:** User creates `/goals/goal-5` with `createdAt: Timestamp(2020, 1, 1)` -> `PERMISSION_DENIED`.
6. **Non-Member Entry List Scraping:** User `eve` (not in `memberUids`) queries `list /goals/goal-1/entries` -> `PERMISSION_DENIED`.
7. **Orphan Entry Creation:** User creates `/goals/nonexistent/entries/e1` -> `PERMISSION_DENIED`.
8. **Invalid Person Enum:** Member creates entry with `person: "Carlos"` -> `PERMISSION_DENIED`.
9. **Negative / Zero Amount Poisoning:** Member creates entry with `amount: -50000` -> `PERMISSION_DENIED`.
10. **Oversized Description Attack:** Member creates entry with `description: "a".repeat(500)` -> `PERMISSION_DENIED`.
11. **ID Poisoning Attack:** Member creates entry at `/goals/goal-1/entries/bad id with spaces!$` -> `PERMISSION_DENIED`.
12. **Unauthorized Self-Join:** User `eve` (not in `invitedEmails`) updates `/goals/goal-1` to append `"eve"` to `memberUids` -> `PERMISSION_DENIED`.
