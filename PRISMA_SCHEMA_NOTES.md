# Grove — Prisma Schema Implementation Notes

**Date:** December 2026  
**Author:** Principal Database Engineer  
**Prisma Version:** `7.10.1` (`@prisma/client@7.10.1`, `@better-auth/prisma-adapter@1.7.29`)  
**Canonical Authorities:** `DATABASE_AUDIT_FINAL_V4.md` + Post-V4 Schema Hardening Corrections  
**Schema & Config Files:** [schema.prisma](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/schema.prisma), [prisma.config.ts](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/prisma.config.ts), [package.json](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/package.json)

---

## 1. Schema Summary & Prisma 7 Alignment

- **Models:** 25 total (4 Better Auth core models + 21 Grove application models)
- **Enums:** 12 total
- **Pinned Toolchain (Prisma 7, not Prisma 8):**
  - `prisma`: `7.10.1`
  - `@prisma/client`: `7.10.1`
  - `@better-auth/prisma-adapter`: `1.7.29` (peer dependency range: `prisma: ^5.0.0 || ^6.0.0 || ^7.0.0`, `@prisma/client: ^5.0.0 || ^6.0.0 || ^7.0.0`)
  - `dotenv`: `18.0.10`
- **Generator & Datasource Configuration (Prisma 7):**
  - `generator client` uses `provider = "prisma-client"`, required `output = "./generated/prisma"`, and `previewFeatures = ["partialIndexes"]` (introduced in Prisma 7.4.0).
  - `datasource db` declares `provider = "postgresql"` only. In Prisma 7, `url` and `directUrl` were removed from `schema.prisma` and moved into [prisma.config.ts](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/prisma.config.ts).
  - [prisma.config.ts](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/prisma.config.ts) provides a single `datasource.url` for CLI migrations (`DIRECT_DATABASE_URL` / fallback), while the application runtime will supply the pooled `DATABASE_URL` via `@prisma/adapter-pg`.
- **Native Timestamp Precision Alignment:**
  - All `TIMESTAMPTZ` columns across both Better Auth and Grove models explicitly specify `@db.Timestamptz(6)` (PostgreSQL's native microsecond `TIMESTAMPTZ` precision).
  - `Profile.quietHoursStart` and `Profile.quietHoursEnd` explicitly specify `@db.Time(6)` (PostgreSQL's native `TIME` precision).
  - Calendar-bound local date columns use `@db.Date`.
- **Placement Note:** When the Turborepo monorepo is scaffolded per [SOFTWARE_ARCHITECTURE.md](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/docs/SOFTWARE_ARCHITECTURE.md), `schema.prisma` moves to `packages/database/prisma/schema.prisma` with `output = "../src/generated/prisma"` and `prisma.config.ts` updated accordingly.

---

## 2. Model-by-Model Explanation

### Better Auth Core Models
1. **`User` (`@@map("user")`)** — Canonical identity table managed by Better Auth (`String @id` for Better Auth string IDs). Includes `sessions` / `accounts` relation names matching `@better-auth/prisma-adapter` `getJoinKeyName`, plus `deletedAt DateTime? @db.Timestamptz(6)` via Better Auth's `user.additionalFields` configuration to support the 72-hour cancellation grace period and 30-day hard-deletion schedule (`DATABASE_DESIGN.md` §1, §20).
2. **`Session` (`@@map("session")`)** — Auth sessions managed by Better Auth (`token`, `expiresAt`, `ipAddress`, `userAgent`). Distinct from Grove's `FocusSession`. Cascades on `User` deletion.
3. **`Account` (`@@map("account")`)** — Auth credentials and future OAuth provider links managed by Better Auth. Cascades on `User` deletion.
4. **`Verification` (`@@map("verification")`)** — Email verification and password-reset tokens managed by Better Auth.

### User Profile & Permanent Device Identity
5. **`Profile`** — 1:1 extension of `User` (`userId @unique`, `onDelete: Cascade`). Holds Grove preferences (IANA `timezone`, `waterDailyTarget`, Pomodoro intervals, `focusDetectionEnabled`, quiet hours `TIME(6)` columns), privacy visibility enums, and derived streak fields (`currentStreak`, `longestStreak`). In completion/reconciliation transactions, `SELECT id FROM "Profile" WHERE "userId" = :userId FOR UPDATE` acts as the per-user serialization lock (`DATABASE_AUDIT_FINAL_V4.md` §4).
6. **`Device`** — Multi-device identity and Expo push tokens (`IOS`, `ANDROID`, `WEB`).
   - Includes **`revokedAt DateTime? @db.Timestamptz(6)`** for soft revocation so device identity remains permanent for historical/offline `FocusSession` attribution.
   - Exposes **`@@unique([id, userId])`** as a composite unique target so `FocusSession` enforces device ownership (`FocusSession.userId == Device.userId`) at the database level.
   - Uses a native Prisma 7.4+ partial unique index `Device_userId_pushToken_key` (`where: { pushToken: { not: null } }`) so multiple `WEB` devices (or revoked devices with `pushToken = NULL`) do not collide.
   - Indexed by `(userId)` and `(userId, revokedAt)`.

### Activities, Focus Sessions & Events
7. **`ActivityType`** — Categories for focused work (`WORK`, `STUDY`, `CODE`, `READ` seeded with `userId = NULL`, plus user custom activities with `userId != NULL`). Redundant `isBuiltIn` boolean removed (`DATABASE_AUDIT.md` Issue 4.1). Uses `isArchived` instead of `deletedAt`. Enforces both custom and built-in name uniqueness via two native Prisma 7.4+ partial unique indexes (`ActivityType_userId_name_key` and `ActivityType_builtin_name_key`).
8. **`FocusSession`** — Authoritative metadata for focus tracking:
   - Client-generated UUID v4 (`@id @default(uuid()) @db.Uuid`).
   - **`deviceId String @db.Uuid` (required, non-nullable)** referencing `Device` via composite FK **`[deviceId, userId] -> [id, userId]`** with **`onDelete: Restrict`**. This enforces both permanent device retention and strict single-user device ownership at the PostgreSQL level (`FocusSession_deviceId_userId_fkey`), while preserving the `User` relation on `userId` (`onDelete: Cascade`). Indexed by `@@index([deviceId, userId])`.
   - `@@unique([id, userId])` composite unique target so `SessionDailySplit` can enforce `SessionDailySplit.userId == FocusSession.userId` at the database level.
   - `activityName` snapshot, `supersededAt` (`@db.Timestamptz(6)`), `status` (`ACTIVE`, `PAUSED`, `COMPLETED`, `SUPERSEDED`, `QUARANTINED`, `CANCELLED`, `ABANDONED`), `clientTimezone`, and derived `totalFocusedSeconds`.
9. **`SessionEvent`** — Append-only authoritative timeline (`V2`–`V4`):
   - **Event Identity:** `id` (client-generated UUID v4) for network retry idempotency.
   - **Event Ordering:** `sequenceNumber` (`Int >= 1`) with `@@unique([sessionId, sequenceNumber])`.
   - **Event Timing:** `clientTimestamp` (`@db.Timestamptz(6)`) for elapsed-duration deltas.
   - **Server Receipt:** `createdAt` (`@db.Timestamptz(6) @default(now())`).

### Projections: Splits, Contributions & Goals
10. **`SessionDailySplit`** — Pure projection (`V3`, `V4`) mapping each valid session's active seconds to calendar dates in `FocusSession.clientTimezone`.
    - **`session FocusSession @relation(fields: [sessionId, userId], references: [id, userId], onDelete: Cascade)`** creates PostgreSQL composite FK `FOREIGN KEY ("sessionId", "userId") REFERENCES "FocusSession"("id", "userId") ON DELETE CASCADE`, guaranteeing `SessionDailySplit.userId` can never diverge from `FocusSession.userId`.
    - Also retains `user User @relation(fields: [userId], references: [id], onDelete: Cascade)`, `@@unique([sessionId, date])`, `@@index([userId, date])`, and `@@index([sessionId, userId])`.
11. **`DailyContribution`** — Pure materialized aggregate (`@@unique([userId, date])`) for O(1)-per-day 365-day contribution grids. Recomputed deterministically inside `Profile FOR UPDATE` transactions from `SessionDailySplit` across `OLD_DATES ∪ NEW_DATES` (`V4` §5, §8).
12. **`Goal`** — Daily/weekly time targets per `ActivityType`. Mutable and user-deletable offline; includes `deletedAt` tombstone and `@@index([userId, updatedAt])` for offline delta sync. References `ActivityType` with `onDelete: Restrict`.

### Social: Friendships, Blocks, Groups, Rooms & Chat
13. **`Friendship`** — Single-row canonical pair model: `userId1`, `userId2`, `actionUserId`, `status`, `@@unique([userId1, userId2])`. Enforces `userId1 < userId2` and `actionUserId IN (userId1, userId2)` via PostgreSQL `CHECK` constraints so simultaneous friend requests collide on `P2002` and safely transition to `ACCEPTED`.
14. **`Block`** — Directional user blocks (`blockerId`, `blockedId`, `@@unique([blockerId, blockedId])`).
15. **`Group`** — Study groups (default `maxMembers = 12`, `deletedAt` soft deletion). `createdBy` is nullable (`String?`) with `onDelete: SetNull`.
16. **`GroupMembership`** — `OWNER` / `MEMBER` roles (`@@unique([groupId, userId])`). Enforces at most one `OWNER` per group via native Prisma 7.4+ partial unique index `GroupMembership_single_owner_idx` (`where: { role: "OWNER" }`). Note: this partial unique index guarantees **at most** one owner, not **at least** one owner; transactional invariants handle ownership transfer and last-owner departure.
17. **`Room`** — Persistent record of `ONE_TO_ONE` and `GROUP` study rooms. Enforces one active room per group via native Prisma 7.4+ partial unique index `Room_active_group_idx` (`where: { closedAt: null, groupId: { not: null } }`). `createdBy` is nullable with `onDelete: SetNull`.
18. **`RoomParticipation`** — Tracks when users joined and left rooms (`joinedAt`, `leftAt`). Uses native Prisma 7.4+ partial index `RoomParticipation_active_room_idx` (`where: { leftAt: null }`).
19. **`ChatMessage`** — Room-scoped ephemeral text messages (max 280 chars via SQL `CHECK` constraint), hard-deleted after 24 hours per UX Blueprint S-22.

### Notifications, Wellness, Reports & Audit
20. **`Notification`** — Persistent in-app/push notification history with `JSONB` `data`, `read`/`readAt`, `deletedAt`, and `updatedAt`.
21. **`NotificationPreference`** — Per-user, per-type boolean toggle (`@@unique([userId, type])`).
22. **`MoodEntry`** — Immutable, private, append-only emotional log (`DRAINED`..`ENERGIZED`). No `deletedAt`. Retains a simple optional FK `sessionId -> FocusSession.id` (`onDelete: SetNull`). A Prisma composite FK `[sessionId, userId] -> [id, userId]` with `onDelete: SetNull` is intentionally **not** used because Prisma's `ON DELETE SET NULL` attempts to null all FK columns (including required `userId`); cross-user session ownership must be enforced in the service layer and verified with integration tests.
23. **`WaterEntry`** — Individual water intake log (`amountMl`, default `250`). Includes `deletedAt` tombstone and `updatedAt` so `updatedAt > lastSyncTimestamp` sync cursors capture undo deletions.
24. **`WeeklyReport`** — Immutable Sunday-evening analytics snapshot (`@@unique([userId, weekStartDate])`).
25. **`AuditLog`** — Security audit trail retained 1 year. `userId` is nullable with `onDelete: SetNull` so deleting an account preserves security logs without FK violations.

---

## 3. Ownership Integrity, Group Concurrency & Safe Account-Deletion Ordering

### Permanent Device Identity & Device Ownership Policy
- Every `FocusSession` requires a non-null `deviceId` referencing `Device` via the composite FK `([deviceId, userId]) -> Device([id, userId])` with `ON DELETE RESTRICT`. A session cannot reference a device belonging to another user, and a referenced device cannot be physically deleted.
- **Device Revocation ("Connected Devices" S-33):** Revoking a device sets `Device.revokedAt = NOW()`, sets `Device.pushToken = NULL`, and deletes the associated Better Auth `session` record. It does **not** physically delete the `Device` row.
- **Stale Device Cleanup Job (90+ days inactive):** May physically delete a `Device` row **only** when zero `FocusSession` rows reference it (`NOT EXISTS (SELECT 1 FROM "FocusSession" fs WHERE fs."deviceId" = "Device"."id")`). Referenced stale devices remain in PostgreSQL with `revokedAt` set and `pushToken = NULL`.
- **Offline Device Genesis:** If an offline client generates a new `Device.id` UUID v4 and starts a `FocusSession` before registering online, the sync transaction upserts the `Device` row (owned by `userId`) prior to inserting `FocusSession`.

### MoodEntry Session Ownership Policy (Application-Enforced)
- `MoodEntry.sessionId` is nullable (`String? @db.Uuid`), `MoodEntry.userId` is required (`String`), and the deletion policy when a `FocusSession` is removed is `onDelete: SetNull` (mood history outlives discarded/deleted sessions).
- **Why no Prisma composite FK `(sessionId, userId)`:** In Prisma, a composite `@relation(fields: [sessionId, userId], references: [id, userId], onDelete: SetNull)` generates `ON DELETE SET NULL` across *all* referencing columns, which would attempt to null `MoodEntry.userId` (violating `NOT NULL` and Prisma validation). While PostgreSQL 15+ supports column-scoped `ON DELETE SET NULL ("sessionId")` in raw SQL, Prisma does not model it natively.
- **Mandatory Service-Layer Enforcement & Integration Tests:**
  - Whenever `MoodEntry` is created or synced with a non-null `sessionId`, the service/transaction **must** verify `FocusSession.findFirst({ where: { id: sessionId, userId: currentUserId } })` and reject any mismatch.
  - Integration tests must verify: (1) linking a `MoodEntry` to another user's `FocusSession` fails, (2) linking to the user's own `FocusSession` succeeds, and (3) deleting that `FocusSession` sets `MoodEntry.sessionId = NULL` while preserving `MoodEntry.userId`.

### ActivityType Ownership Policy (`FocusSession` & `Goal`)
- Because a foreign key cannot express the disjunctive rule `ActivityType.userId IS NULL OR ActivityType.userId = currentUserId`, the future service layer **must** enforce this check on every `FocusSession` start/sync and every `Goal` create/update/sync:
  - Allowed: built-in global `ActivityType` (`ActivityType.userId IS NULL`), **or** the user's own custom `ActivityType` (`ActivityType.userId === targetUserId`).
  - Forbidden: referencing any `ActivityType` where `ActivityType.userId !== null && ActivityType.userId !== targetUserId` (even if an attacker guesses a UUID).
  - Integration tests must explicitly test rejection of cross-user custom `ActivityType` references for both `FocusSession` and `Goal`.

### Group Concurrency & Ownership Invariants
- **Database Guard (`GroupMembership_single_owner_idx`):** `@@unique([groupId], map: "GroupMembership_single_owner_idx", where: { role: "OWNER" })` enforces at the PostgreSQL level that a group has **at most one** `OWNER` at any moment. It explicitly **does not** guarantee *at least* one owner.
- **Mandatory Transactional Locking (`Group FOR UPDATE`):** All group membership and lifecycle mutations (`join`, `leave`, `removeMember`, `transferOwnership`, `updateGroup`) must open an ACID transaction and lock the parent row first:
  `SELECT id, "maxMembers", "deletedAt" FROM "Group" WHERE id = :groupId FOR UPDATE;`
  1. **Concurrent Join Requests & Member Limit:** With the `Group` row locked, verify `deletedAt IS NULL`, verify `COUNT(*) < Group.maxMembers` on `GroupMembership`, and insert the new `MEMBER` row. Concurrent joins serialize cleanly without exceeding `maxMembers`.
  2. **Explicit Ownership Transfer:** With `Group` locked, verify actor is current `OWNER` and target is an existing `MEMBER`; demote the current `OWNER` to `MEMBER` **first**, then promote the target to `OWNER` so `GroupMembership_single_owner_idx` is never transiently violated.
  3. **Owner Departure & Last-Owner Departure:** With `Group` locked, query remaining members ordered by `joinedAt ASC, id ASC`. If remaining members exist, delete the departing owner's `GroupMembership` row **first**, then promote the longest-standing member (`LIMIT 1`) to `OWNER`. If zero other members remain (last-owner departure), delete the last `GroupMembership` row, set `Group.deletedAt = NOW()`, and close any open `Room` (`closedAt = NOW()`) in the same transaction.

### Safe Account-Deletion Ordering (30-Day Hard Delete Job)
Because `FocusSession` references `Device` via `([deviceId, userId]) -> Device([id, userId])` with `ON DELETE RESTRICT` while both `FocusSession.userId` and `Device.userId` reference `user.id` with `ON DELETE CASCADE`, executing `DELETE FROM "user" WHERE id = :userId` directly while `FocusSession` and `Device` rows both exist can fail with a foreign-key violation if PostgreSQL attempts to cascade-delete `Device` before `FocusSession`.

Therefore, the background account-deletion job (executing sequentially after the 30-day grace period) **must** enforce this ordering:
1. Delete `FocusSession` rows for `userId` first (cascades `SessionEvent` and `SessionDailySplit`; `MoodEntry.sessionId` transitions to `NULL`, or delete `MoodEntry` first).
2. Delete remaining user-owned records: `Goal`, `DailyContribution`, `MoodEntry`, `WaterEntry`, `WeeklyReport`, `Notification`, `NotificationPreference`, `Friendship`, `Block`, `GroupMembership` (after running transactional group ownership transfer / empty-group soft-deletion), `ChatMessage`, `RoomParticipation`, custom `ActivityType`s.
3. Delete `Device` rows for `userId` **only after step 1 succeeds** (zero `FocusSession` rows now reference those devices, so `FocusSession_deviceId_userId_fkey` `ON DELETE RESTRICT` passes deterministically).
4. Let `Group.createdBy`, `Room.createdBy`, and `AuditLog.userId` transition to `NULL` (via `ON DELETE SET NULL`).
5. Finally delete Better Auth `session`, `account`, and `user` rows.

---

## 4. Client/Server Clock-Skew Policy (Supersession & Quarantine Without Mutating Raw Events)

### Invariant: Raw `SessionEvent` Rows Are Never Altered
Every `SessionEvent` row is stored verbatim with its original `clientTimestamp`, `sequenceNumber`, `id`, and server receipt `createdAt`. Clock-skew handling operates exclusively on derived state (`FocusSession.status`, `FocusSession.totalFocusedSeconds`, and `SessionDailySplit`).

### Quarantine Rules (Intra-Session & Forward-Skew Guards)
A session is transitioned to `status = QUARANTINED`, `totalFocusedSeconds = 0`, and all `SessionDailySplit` rows for that `sessionId` are deleted whenever any of the following occurs:
1. **Backward Clock Jump:** Ordered by `sequenceNumber ASC`, any consecutive pair satisfies `clientTimestamp(N+1) < clientTimestamp(N)`.
2. **Future-Dated Clock Skew:** Any event's `clientTimestamp` exceeds its server receipt `createdAt` by more than the allowed NTP drift tolerance (`+5 minutes`: `clientTimestamp > createdAt + INTERVAL '5 minutes'`). This prevents a fast client clock from claiming focus time in future calendar dates or artificially outrunning a supersession cutoff.
3. **Excessive Duration:** Total reconstructed active focus duration exceeds `86,400` seconds (24 hours).

### Supersession Boundary Policy (`supersededAt`)
When Device B takes control online, the server sets `supersededAt = NOW()` (server time) on Device A's `FocusSession` and marks its `status = SUPERSEDED`. When Device A reconnects and submits offline events:
- **Raw Preservation:** All valid pre- and post-supersession `SessionEvent` rows from Device A are stored unmodified for audit/debugging.
- **Boundary Clamping:** Active focus intervals `(intervalStart, intervalEnd)` derived from `SessionEvent` are clamped against `supersededAt`:
  - `effectiveEnd = MIN(intervalEnd_clientTimestamp, session.supersededAt)`
  - Any interval where `intervalStart_clientTimestamp >= session.supersededAt` contributes `0` seconds.
- **Skew Interactions:**
  - *Small forward skew (`<= +5 min` within tolerance):* `MIN(intervalEnd, supersededAt)` trims at most the small skew; no overlap with Device B is possible.
  - *Large forward skew (`> +5 min`):* Caught by the forward-skew quarantine rule (`clientTimestamp > createdAt + 5m` -> `QUARANTINED`), preventing a skewed clock from inflating pre-supersession time.
  - *Slow client clock (`clientTimestamp < realTime`):* Pre-supersession intervals ending before `supersededAt` preserve full duration; intervals continuing across `supersededAt` clamp at `supersededAt` (bounded by the slow skew, and strictly non-overlapping on the server timeline after `supersededAt`).

---

## 5. Prisma 7.4+ Partial Index Support vs. Raw SQL Constraints

### Natively Expressed in `schema.prisma` (Prisma `7.10.1` + `partialIndexes`)
Starting in Prisma ORM `7.4.0`, `previewFeatures = ["partialIndexes"]` supports filtered `where` clauses directly in `schema.prisma` and generates valid PostgreSQL partial indexes (verified via `prisma migrate diff`):
1. **`Room_active_group_idx`**: `@@unique([groupId], map: "Room_active_group_idx", where: { closedAt: null, groupId: { not: null } })`
   -> Generates `CREATE UNIQUE INDEX "Room_active_group_idx" ON "Room"("groupId") WHERE ("closedAt" IS NULL AND "groupId" IS NOT NULL);`
2. **`Device_userId_pushToken_key`**: `@@unique([userId, pushToken], map: "Device_userId_pushToken_key", where: { pushToken: { not: null } })`
   -> Generates `CREATE UNIQUE INDEX "Device_userId_pushToken_key" ON "Device"("userId", "pushToken") WHERE ("pushToken" IS NOT NULL);`
3. **`ActivityType_userId_name_key`**: `@@unique([userId, name], map: "ActivityType_userId_name_key", where: { userId: { not: null } })`
   -> Generates `CREATE UNIQUE INDEX "ActivityType_userId_name_key" ON "ActivityType"("userId", "name") WHERE ("userId" IS NOT NULL);`
4. **`ActivityType_builtin_name_key`**: `@@unique([name], map: "ActivityType_builtin_name_key", where: { userId: null })`
   -> Generates `CREATE UNIQUE INDEX "ActivityType_builtin_name_key" ON "ActivityType"("name") WHERE ("userId" IS NULL);`
5. **`RoomParticipation_active_room_idx`**: `@@index([roomId], map: "RoomParticipation_active_room_idx", where: { leftAt: null })`
   -> Generates `CREATE INDEX "RoomParticipation_active_room_idx" ON "RoomParticipation"("roomId") WHERE ("leftAt" IS NULL);`
6. **`GroupMembership_single_owner_idx`**: `@@unique([groupId], map: "GroupMembership_single_owner_idx", where: { role: "OWNER" })` (Note: Prisma 7.10.1's `partialIndexes` parser requires quoted string literals for enum values in `where:`, not bare identifiers.)
   -> Generates `CREATE UNIQUE INDEX "GroupMembership_single_owner_idx" ON "GroupMembership"("groupId") WHERE ("role" = 'OWNER');`

### Constraints Retained in Raw SQL Migrations (`CHECK` Constraints)
Prisma 7.10.1 still has **no DSL syntax** for PostgreSQL `CHECK` constraints, so the following must be appended to a custom migration (`prisma migrate dev --create-only`):

```sql
-- Friendship canonical pair & actor validation
ALTER TABLE "Friendship"
  ADD CONSTRAINT "Friendship_canonical_pair_check"
  CHECK ("userId1" < "userId2");

ALTER TABLE "Friendship"
  ADD CONSTRAINT "Friendship_action_user_check"
  CHECK ("actionUserId" = "userId1" OR "actionUserId" = "userId2");

-- Block self-block prevention
ALTER TABLE "Block"
  ADD CONSTRAINT "Block_no_self_block_check"
  CHECK ("blockerId" <> "blockedId");

-- Profile positive thresholds
ALTER TABLE "Profile"
  ADD CONSTRAINT "Profile_positive_targets_check"
  CHECK (
    "waterDailyTarget" > 0
    AND "pomodoroDuration" > 0
    AND "pomodoroBreak" > 0
    AND "pomodoroLongBreak" > 0
    AND "currentStreak" >= 0
    AND "longestStreak" >= 0
  );

-- FocusSession sanity checks (QUARANTINED exempt from completedAt >= startedAt due to clock skew)
ALTER TABLE "FocusSession"
  ADD CONSTRAINT "FocusSession_target_positive_check"
  CHECK ("targetDurationSeconds" IS NULL OR "targetDurationSeconds" > 0);

ALTER TABLE "FocusSession"
  ADD CONSTRAINT "FocusSession_focused_nonnegative_check"
  CHECK ("totalFocusedSeconds" >= 0);

ALTER TABLE "FocusSession"
  ADD CONSTRAINT "FocusSession_completed_after_started_check"
  CHECK (
    "completedAt" IS NULL
    OR "status" = 'QUARANTINED'
    OR "completedAt" >= "startedAt"
  );

-- SessionEvent monotonic sequence floor
ALTER TABLE "SessionEvent"
  ADD CONSTRAINT "SessionEvent_sequence_positive_check"
  CHECK ("sequenceNumber" >= 1);

-- SessionDailySplit & DailyContribution non-negative invariants
ALTER TABLE "SessionDailySplit"
  ADD CONSTRAINT "SessionDailySplit_active_nonnegative_check"
  CHECK ("activeSeconds" >= 0);

ALTER TABLE "DailyContribution"
  ADD CONSTRAINT "DailyContribution_nonnegative_check"
  CHECK ("totalFocusedSeconds" >= 0 AND "sessionsCount" >= 0);

-- Goal invariants
ALTER TABLE "Goal"
  ADD CONSTRAINT "Goal_target_positive_check"
  CHECK ("targetDurationSeconds" > 0);

ALTER TABLE "Goal"
  ADD CONSTRAINT "Goal_date_range_check"
  CHECK ("endDate" >= "startDate");

-- Group & Room invariants
ALTER TABLE "Group"
  ADD CONSTRAINT "Group_name_length_check"
  CHECK (char_length("name") > 0 AND char_length("name") <= 40);

ALTER TABLE "Group"
  ADD CONSTRAINT "Group_description_length_check"
  CHECK ("description" IS NULL OR char_length("description") <= 200);

ALTER TABLE "Group"
  ADD CONSTRAINT "Group_max_members_positive_check"
  CHECK ("maxMembers" > 0);

ALTER TABLE "Room"
  ADD CONSTRAINT "Room_type_group_consistency_check"
  CHECK (
    ("type" = 'GROUP' AND "groupId" IS NOT NULL)
    OR ("type" = 'ONE_TO_ONE' AND "groupId" IS NULL)
  );

-- ChatMessage length invariant (UX Blueprint S-22)
ALTER TABLE "ChatMessage"
  ADD CONSTRAINT "ChatMessage_content_length_check"
  CHECK (char_length("content") > 0 AND char_length("content") <= 280);

-- WaterEntry positive amount
ALTER TABLE "WaterEntry"
  ADD CONSTRAINT "WaterEntry_amount_positive_check"
  CHECK ("amountMl" > 0);

-- WeeklyReport sanity invariants
ALTER TABLE "WeeklyReport"
  ADD CONSTRAINT "WeeklyReport_date_range_check"
  CHECK ("weekEndDate" >= "weekStartDate");

ALTER TABLE "WeeklyReport"
  ADD CONSTRAINT "WeeklyReport_nonnegative_metrics_check"
  CHECK (
    "totalFocusedSeconds" >= 0
    AND "previousWeekFocusedSeconds" >= 0
    AND "sessionsCompleted" >= 0
    AND "goalsCompleted" >= 0
    AND "totalGoals" >= 0
    AND "streakAtEndOfWeek" >= 0
    AND "bestDayFocusedSeconds" >= 0
  );
```

*(Note: If covering `INCLUDE` indexes such as `CREATE INDEX ... INCLUDE ("totalFocusedSeconds", "goalCompleted")` on `DailyContribution` are later needed at scale, those also require raw SQL.)*

---

## 6. Assumptions & Unresolved Questions

### Assumptions
1. **`WeeklyReport` Columns:** Mapped from `UX_BLUEPRINT.md` S-27 (`weekEndDate`, `totalFocusedSeconds`, `previousWeekFocusedSeconds`, `sessionsCompleted`, `goalsCompleted`, `totalGoals`, `streakAtEndOfWeek`, `bestDayDate`, `bestDayFocusedSeconds`) plus `DATABASE_DESIGN.md` §30 (`id`, `userId`, `weekStartDate`, `UNIQUE(userId, weekStartDate)`).
2. **Better Auth `deletedAt` Field:** Assumes Better Auth is configured with `user.additionalFields.deletedAt`.
3. **Runtime Driver Adapter:** Under Prisma 7, the NestJS runtime will initialize `PrismaClient` with `@prisma/adapter-pg` and `pg.Pool` using pooled `DATABASE_URL`, while `prisma.config.ts` serves `DIRECT_DATABASE_URL` to Prisma CLI commands.

### Unresolved Questions (Non-Blocking for Schema Freeze)
1. **Device-to-Better-Auth-Session Mapping (`S-33`):** Logging out a connected device revokes `Device` (`revokedAt = NOW()`, `pushToken = NULL`) and deletes its Better Auth `session` record. Resolving which Better Auth `session` corresponds to a `Device` can be wired via Better Auth `session.additionalFields` (`deviceId`) during auth implementation without changing Grove's core domain tables.
2. **PostgreSQL Execution Against Live Neon DB:** Schema syntax, partial indexes, composite FKs, and DDL generation were validated against Prisma 7.10.1's schema engine (`prisma validate` and `prisma migrate diff`), while applying the raw SQL `CHECK` constraints against a live PostgreSQL server remains to be run when the Neon database and migration folder are initialized.

---

## 7. `DATABASE_AUDIT_FINAL_V4.md` & Post-V4 Requirements Checklist

- [x] Permanent `Device` identity + device ownership integrity (`Device.revokedAt`, `Device @@unique([id, userId])`, required `FocusSession.deviceId`, `[deviceId, userId] -> [id, userId]` `onDelete: Restrict`, safe account-deletion order)
- [x] Composite FK enforcing `SessionDailySplit.userId == FocusSession.userId` (`FocusSession @@unique([id, userId])` + `SessionDailySplit @relation(fields: [sessionId, userId], references: [id, userId], onDelete: Cascade)`)
- [x] `MoodEntry` simple FK retained (`onDelete: SetNull`) with mandatory service-layer ownership check & integration test requirement documented
- [x] `ActivityType` global-or-owner enforcement documented for `FocusSession` and `Goal` service layers
- [x] `GroupMembership_single_owner_idx` (`WHERE "role" = 'OWNER'`) + `Group FOR UPDATE` concurrency protocol documented
- [x] Pinned Prisma `7.10.1` + `@better-auth/prisma-adapter@1.7.29`, `prisma-client` generator + `output`, `prisma.config.ts`, no Prisma 8
- [x] Native PostgreSQL `@db.Timestamptz(6)` / `@db.Time(6)` precision aligned uniformly across all models
- [x] Prisma 7.4+ `partialIndexes` enabled and used natively for all 6 partial indexes, with `CHECK` constraints retained in raw SQL
- [x] Client/server clock-skew policy documented for supersession and quarantine without mutating raw `SessionEvent`s
- [x] `SUPERSEDED` and `QUARANTINED` states + `supersededAt` on `FocusSession`
- [x] Event identity (`SessionEvent.id`), monotonic ordering (`sequenceNumber`), elapsed timing (`clientTimestamp`), server receipt (`createdAt`)
- [x] Canonical `Friendship` pairs (`userId1 < userId2`, `actionUserId`)
- [x] Selective tombstones (`Goal`, `WaterEntry`, `Group`, `Notification`, `User`)
- [x] `AuditLog.userId` nullable with `onDelete: SetNull`
