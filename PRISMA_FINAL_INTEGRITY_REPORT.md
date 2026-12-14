# Grove — Final Prisma Ownership Integrity & Validation Report

**Date:** December 2026  
**Prisma Version:** `7.10.1` (`@prisma/client@7.10.1`, `@prisma/adapter-pg@7.10.1`, `@better-auth/prisma-adapter@1.7.29`, `better-auth@1.7.29`)  
**Schema:** [schema.prisma](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/schema.prisma)  
**Notes:** [PRISMA_SCHEMA_NOTES.md](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/PRISMA_SCHEMA_NOTES.md)

---

## 1. Ownership Integrity & Concurrency Review Findings

### 1.1 Device Ownership Integrity (`FocusSession` → `Device`)
- **Schema Change:**
  - Added `@@unique([id, userId])` on `Device`.
  - Updated `FocusSession.device` relation from `fields: [deviceId], references: [id]` to `fields: [deviceId, userId], references: [id, userId], onDelete: Restrict`.
  - Kept `FocusSession.deviceId` required (`String @db.Uuid`), kept `FocusSession.user` (`fields: [userId], references: [id], onDelete: Cascade`), and updated index to `@@index([deviceId, userId])`.
- **Verified PostgreSQL DDL (`prisma migrate diff`):**
  ```sql
  CREATE UNIQUE INDEX "Device_id_userId_key" ON "Device"("id", "userId");
  CREATE INDEX "FocusSession_deviceId_userId_idx" ON "FocusSession"("deviceId", "userId");
  ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_deviceId_userId_fkey"
    FOREIGN KEY ("deviceId", "userId") REFERENCES "Device"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;
  ```
- **Guarantee:** PostgreSQL rejects any `FocusSession` whose `(deviceId, userId)` does not match an owned `(id, userId)` row in `Device`, and blocks physical deletion of any `Device` referenced by a `FocusSession`.

### 1.2 MoodEntry Session Ownership (`MoodEntry` → `FocusSession`)
- **Evaluation of Composite FK `[sessionId, userId]` with `SetNull`:**
  - `MoodEntry.sessionId` is nullable (`String? @db.Uuid`), while `MoodEntry.userId` is required (`String`).
  - A Prisma composite `@relation(fields: [sessionId, userId], references: [id, userId], onDelete: SetNull)` is **unsafe/invalid** because standard `ON DELETE SET NULL` attempts to null *every* column in the FK (`sessionId` AND required `userId`).
  - Although PostgreSQL 15+ supports column-scoped `ON DELETE SET NULL ("sessionId")` in raw SQL, Prisma 7 does not express column-level `SET NULL` in `schema.prisma`.
- **Decision:** Retained the simple FK `session FocusSession? @relation(fields: [sessionId], references: [id], onDelete: SetNull)` so deleting a `FocusSession` cleanly nulls only `MoodEntry.sessionId`.
- **Mandatory Application Enforcement & Integration Tests (Documented in `PRISMA_SCHEMA_NOTES.md` §3):**
  - Service layer must query `FocusSession` with `{ id: sessionId, userId: currentUserId }` before creating/syncing a `MoodEntry` with `sessionId`.
  - Integration tests must prove cross-user `MoodEntry.sessionId` rejection and safe `SetNull` preservation on session deletion.

### 1.3 ActivityType Ownership (`FocusSession` & `Goal`)
- `ActivityType` allows both global built-in types (`userId IS NULL`) and user custom types (`userId = currentUserId`).
- Because relational FKs cannot express `ActivityType.userId IS NULL OR ActivityType.userId = currentUserId`, the service layer **must** verify this predicate on every `FocusSession` start/sync and every `Goal` create/update/sync, rejecting references to another user's custom `ActivityType`. Integration tests must cover both `FocusSession` and `Goal`.

### 1.4 Group Invariants & Concurrency
- **Partial Unique Index Added (`GroupMembership_single_owner_idx`):**
  - Added `@@unique([groupId], map: "GroupMembership_single_owner_idx", where: { role: "OWNER" })` to `GroupMembership`.
  - **Verified PostgreSQL DDL (`prisma migrate diff`):**
    ```sql
    CREATE UNIQUE INDEX "GroupMembership_single_owner_idx" ON "GroupMembership"("groupId") WHERE ("role" = 'OWNER');
    ```
  - **Important Scope Note:** This index enforces **at most** one `OWNER` per group; it does **not** guarantee *at least* one `OWNER`.
- **Transactional Enforcement (`Group FOR UPDATE`) Documented:**
  - Concurrent joins, member-limit checks (`COUNT(*) < Group.maxMembers`), explicit ownership transfers (demote existing owner before promoting target), and owner/last-owner departures (delete departing owner before promoting longest-standing member, or soft-delete empty `Group` + close active `Room`) all acquire `SELECT ... FROM "Group" WHERE id = :groupId FOR UPDATE` inside an ACID transaction.

### 1.5 Account Hard-Deletion Ordering
- Verified interaction between `FocusSession.deviceId` (`[deviceId, userId] -> Device[id, userId] ON DELETE RESTRICT`), `FocusSession.userId` (`ON DELETE CASCADE`), and `Device.userId` (`ON DELETE CASCADE`):
  - A direct `DELETE FROM "user"` can fail if PostgreSQL cascades to `Device` before `FocusSession`.
  - Documented strict sequential deletion order in `PRISMA_SCHEMA_NOTES.md` §3:
    1. Delete `FocusSession` rows (cascading `SessionEvent` and `SessionDailySplit`; setting `MoodEntry.sessionId = NULL` or deleting `MoodEntry` first).
    2. Delete all remaining user-owned domain records (`Goal`, `DailyContribution`, `MoodEntry`, `WaterEntry`, `WeeklyReport`, `Notification`, `NotificationPreference`, `Friendship`, `Block`, `GroupMembership` after ownership transfer/group soft-delete, `ChatMessage`, `RoomParticipation`, custom `ActivityType`s).
    3. Delete `Device` rows for `userId` (safe once zero `FocusSession` rows reference them).
    4. Let `Group.createdBy`, `Room.createdBy`, and `AuditLog.userId` become `NULL` (`ON DELETE SET NULL`).
    5. Delete Better Auth `session`, `account`, and `user` rows.

---

## 2. Validation Commands & Actual Outputs

All commands were executed against `schema.prisma` using `prisma.config.ts` (`Prisma CLI 7.10.1`).

### Error Caught & Fixed During Validation
- **Initial attempt:** `where: { role: OWNER }` on `GroupMembership_single_owner_idx` failed in `prisma format` / `prisma validate` / `prisma generate` / `prisma migrate diff` with `Error: P1012` (`Invalid value 'OWNER' in where clause. Expected true, false, null, a string, a number, or an object like { not: null }.`).
- **Fix:** Updated to quoted enum literal `where: { role: "OWNER" }`.

### Final Passing Validation Run (After Final Edit)

```powershell
.\node_modules\.bin\prisma format
.\node_modules\.bin\prisma validate
.\node_modules\.bin\prisma generate
.\node_modules\.bin\prisma migrate diff --from-empty --to-schema schema.prisma --script
```

| Command | Exit Code | Observed Output |
|---|---|---|
| `prisma format` | `0` | `Loaded Prisma config from prisma.config.ts. Prisma schema loaded from schema.prisma. Formatted schema.prisma in 126ms 🚀` |
| `prisma validate` | `0` | `Loaded Prisma config from prisma.config.ts. Prisma schema loaded from schema.prisma. The schema at schema.prisma is valid 🚀` |
| `prisma generate` | `0` | `Loaded Prisma config from prisma.config.ts. Prisma schema loaded from schema.prisma. ✔ Generated Prisma Client (7.10.1) to .\generated\prisma in 804ms` |
| `prisma migrate diff --from-empty --to-schema schema.prisma --script` | `0` | Emitted complete PostgreSQL DDL (714 lines) including `Device_id_userId_key`, `FocusSession_deviceId_userId_idx`, `FocusSession_deviceId_userId_fkey` (`ON DELETE RESTRICT`), `SessionDailySplit_sessionId_userId_fkey`, and `GroupMembership_single_owner_idx`. |

### Live Migration Status
- **Not Executed:** Live migrations (`prisma migrate dev` / `prisma migrate deploy`) and the raw SQL `CHECK` constraints in [PRISMA_SCHEMA_NOTES.md](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/PRISMA_SCHEMA_NOTES.md) §5 were **not** run because no PostgreSQL / Neon database instance has been provisioned yet.
