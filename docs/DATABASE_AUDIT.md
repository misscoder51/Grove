# Grove — Database Architecture Audit

**Date:** August 2026
**Auditor:** Principal Engineer
**Status:** Audit Complete

## 1. Executive Verdict

**APPROVED WITH REQUIRED CHANGES**

The proposed `DATABASE_DESIGN.md` is a highly robust, production-grade specification. The separation of `FocusSession` and `SessionEvent`, the use of client-generated UUIDs, and the rejection of premature scaling technologies are excellent architectural decisions. 

However, there are three critical flaws in the offline synchronization and calculation logic that will result in silent data corruption or synchronization failures if implemented as-is. These must be corrected before the Prisma schema is finalized.

---

## 2. Critical Issues

### Issue 2.1: Offline Session Duration Calculation
* **Description:** Section 7 states that `SessionEvent.timestamp` (server-assigned) is authoritative for duration calculations, while `clientTimestamp` is only for conflict ordering. 
* **The Flaw:** If a user completes a 2-hour session while entirely offline and then syncs, all 4 events (Started, Paused, Resumed, Completed) will reach the server simultaneously. The server will assign them near-identical `timestamp` values. The calculated session duration will be 0 seconds.
* **Resolution:** Duration calculations **MUST** use `clientTimestamp`. The server must trust `clientTimestamp` for relative duration math within a session. The server `timestamp` is only useful as `createdAt` for database insertion tracking. 

### Issue 2.2: Offline Deletion Sync (Missing Tombstones)
* **Description:** Section 18 states the client syncs by requesting records where `updatedAt > lastSyncTimestamp`. Section 20 mandates hard deletion for `Goal`, `WaterEntry`, and `MoodEntry`.
* **The Flaw:** If a device hard-deletes a `Goal` on the server, a second device syncing later will request `updatedAt > lastSyncCursor`. The deleted goal will simply not be in the payload. Device B will never know it was deleted and will keep it forever (or erroneously re-sync it back to the server). 
* **Resolution:** Any entity that syncs offline and can be explicitly deleted by the user must use **soft deletes (`deletedAt`)**. This includes `Goal`, `WaterEntry`, `MoodEntry`, and `ActivityType`. Hard deletions can only occur via a background sweep safely outside the sync window (e.g., 30 days after `deletedAt`).

### Issue 2.3: Friendship Directionality & Duplicate States
* **Description:** Section 4 uses a single-row friendship model with `requesterId` and `addresseeId` and a unique constraint `UNIQUE(requesterId, addresseeId)`.
* **The Flaw:** This constraint does not prevent `(User A, User B)` and `(User B, User A)` from existing simultaneously. If A requests B, and B separately requests A before seeing A's request, two rows are created. This violates the single-row invariant.
* **Resolution:** Canonicalize the rows. The columns should be `userId1` and `userId2` with a `CHECK (userId1 < userId2)`. Add a third column `actionUserId` (who initiated the current status). The unique constraint becomes `UNIQUE(userId1, userId2)`.

---

## 3. Medium Issues

### Issue 3.1: AuditLog Anonymization vs. Foreign Keys
* **Description:** Section 20 states that upon account deletion, the `AuditLog` `userId` is set to `[DELETED]`.
* **The Flaw:** `userId` is a Foreign Key to `user.id`. You cannot insert the literal string `[DELETED]` without violating referential integrity.
* **Resolution:** `AuditLog.userId` must be `ON DELETE SET NULL`. During anonymization, nullify the column. If tracking is required, the original ID can be moved to the `metadata` JSONB blob before nulling.

### Issue 3.2: Group Active Room Constraint
* **Description:** Section 13 states "A group has at most one active room... enforced at the application level."
* **The Flaw:** Application-level uniqueness under concurrent load (e.g., two users tapping "Join" simultaneously on a cold room) leads to race conditions and orphaned rooms. 
* **Resolution:** Enforce this at the PostgreSQL level using a partial unique index: `CREATE UNIQUE INDEX idx_group_active_room ON Room(groupId) WHERE closedAt IS NULL;`.

---

## 4. Minor Issues

### Issue 4.1: ActivityType Redundancy
* **Description:** `ActivityType` has both `userId IS NULL` and `isBuiltIn = true`. 
* **Resolution:** `isBuiltIn` is entirely redundant. If `userId` is null, it's a global built-in activity. Remove `isBuiltIn` to simplify the schema and avoid state mismatch.

### Issue 4.2: Better Auth `id` Type
* **Description:** `userId` references are specified as `TEXT`. 
* **Confirmation:** This is actually correct. Better Auth defaults to string IDs (cuid/nanoid), not UUIDs. `Profile.userId` being `TEXT` is the correct data type mapping.

---

## 5. Cross-Document Conflicts

| Subject | Conflicting Documents | Current DB Proposal | Resolution / Recommendation |
| :--- | :--- | :--- | :--- |
| **Chat Retention** | UX Blueprint (24h) vs. Architecture (90 days) | 24 hours | **Keep 24 hours.** The UX Blueprint explicitly promises the user that messages disappear. Product privacy promises trump architectural defaults. |
| **Midnight Crossover** | PRD (Split proportionally) vs. DB Design (Assign to Start Date) | Start Date | **Enforce PRD (Proportional).** The DB document is correct that single-day assignment is simpler, but if the PRD demands proportional split, the DB schema supports it. The application layer must compute the split and insert TWO `DailyContribution` rows if a session crosses midnight. |
| **Offline Social** | DB Design ("Friend requests require network") vs UX Blueprint ("Friend requests queue offline") | Server authoritative | **Keep DB Design.** Social coordination (like friend requests) requires a single source of truth. Attempting to LWW friend requests leads to impossible states. Offline UI should queue them, but the DB treats them as standard server-authoritative inserts. |

---

## 6. Required Schema Changes

The following changes must be applied to the Prisma implementation:

1. **FocusSession / SessionEvent:** 
   - Update calculation algorithms to use `clientTimestamp`.
2. **Soft Deletes for Synced Entities:** 
   - Add `deletedAt` (`TIMESTAMPTZ`, nullable) to `Goal`, `WaterEntry`, `MoodEntry`.
   - Update sync queries to return soft-deleted records.
3. **Friendship Model:**
   - Change `requesterId` / `addresseeId` to `userId1` / `userId2`.
   - Add `CHECK (userId1 < userId2)`.
   - Add `actionUserId` (FK to user.id).
4. **AuditLog:**
   - Ensure `userId` is `ON DELETE SET NULL`.
5. **Room:**
   - Add partial unique index: `@@unique([groupId], map: "idx_group_active_room")` for records where `closedAt == null`.
6. **ActivityType:**
   - Remove `isBuiltIn` boolean.

---

## 7. Things That Are Already Correct (Do Not Change)

* **DailyContribution Aggregation:** Generating a GitHub-style calendar from raw session events would be a massive performance bottleneck. The `DailyContribution` write-through aggregate is the exact right pattern.
* **Separating Sessions and Events:** Storing pauses and breaks as explicit rows is critical for accurate offline math and analytical insight.
* **LWW with server tiebreaker:** Correctly scoped to single-user data (Settings, Goals).
* **Push Token isolation:** Storing Expo Push tokens in a separate `Device` table rather than on the `Profile` correctly handles multi-device users.
* **No WebSocket state in Postgres:** Keeping WebRTC signaling and active presence in Redis prevents immense database churn. 

---

## 8. Final Recommendation

The `DATABASE_DESIGN.md` document, **inclusive of the modifications listed in Section 6 of this audit**, is mathematically sound, highly scalable, and fully supports the PRD and UX Blueprint. 

Once the Prisma engineer applies these corrections, the database schema is **ready to be frozen for implementation.**
