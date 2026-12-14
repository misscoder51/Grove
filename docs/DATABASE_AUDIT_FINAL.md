# Grove — Final Database Architecture Audit

**Date:** August 2026
**Auditor:** Principal Engineer
**Status:** Final Verification Complete

## 1. Executive Verdict

**APPROVED WITH REQUIRED CHANGES**

The proposed architecture is highly robust. This final revision corrects the offline session event ordering mechanism, refines the exact constraints needed for active study rooms, and tightens the offline deletion strategy. Once these specific schema and application-layer changes are applied, the database design is ready for Prisma schema generation and backend implementation.

---

## 2. Critical Issues

### Issue 2.1: Inadequate Offline Session Timestamp Model
* **The Flaw:** Simply trusting `clientTimestamp` for both ordering and duration leaves the system vulnerable to out-of-order delivery, malicious duration inflation, and clock skew. Relying purely on time for ordering offline events is unsafe.
* **Resolution:** Introduce a strict `sequenceNumber` for Session Events. (See Section 9 for full rules).

### Issue 2.2: Flawed Prisma Representation of Active Room Constraint
* **The Flaw:** A standard Prisma `@@unique([groupId])` constraint would permanently restrict a group to a single room in its entire history, breaking historical analytics.
* **Resolution:** A PostgreSQL partial unique index must be created via a manual raw SQL migration. (See Section 7 for exact implementation).

---

## 3. Medium Issues

### Issue 3.1: Friendship State Collisions
* **The Flaw:** `UNIQUE(requesterId, addresseeId)` allows duplicate bidirectional relationships. 
* **Resolution:** Enforce a canonical pair `(userId1, userId2)` where `userId1 < userId2`. This guarantees a single relationship row between any two users, regardless of who initiated it. (See Section 6 for state machine details).

### Issue 3.2: Overbroad Tombstone Recommendation
* **The Flaw:** The previous audit aggressively recommended soft deletion for all synced entities. This violates the append-only/immutable product requirements for certain domains.
* **Resolution:** Soft deletion (`deletedAt`) is strictly limited to mutable entities that can be explicitly deleted by the user after syncing. (See Section 8).

---

## 4. Minor Issues

### Issue 4.1: AuditLog Anonymization Inconsistency
* **The Flaw:** Setting `userId` to `[DELETED]` violates the `user.id` foreign key.
* **Resolution:** `AuditLog.userId` (the actor) must use `ON DELETE SET NULL`. If the audited action is `ACCOUNT_DELETED`, the `targetId` field (which is a standard `TEXT` column, not a foreign key) stores the deleted user's ID, preserving the security record without breaking referential integrity.

---

## 5. Cross-Document Conflicts

| Subject | Conflicting Documents | Final Resolution |
| :--- | :--- | :--- |
| **Chat Retention** | UX Blueprint (24h) vs. Architecture (90d) | **24 hours.** Preserved from previous audit. UX Blueprint privacy promises are paramount. |
| **Midnight Crossover** | PRD (Proportional Split) vs. DB Design (Start-Date Assignment) | **Proportional Split.** The PRD requirement is enforced. This is handled entirely at the application layer via atomic multi-upsert logic (Detailed in Section 6). |
| **Offline Social** | UX (Offline Queuing) vs. DB (Network Required) | **Network Required for Social.** Friendship actions and room joins are inherently synchronous server-authoritative actions. Offline queuing is a UI concern; the DB requires the network. |

---

## 6. Finalized Database Decisions

### Friendship Canonical Pair Implementation
* **Schema:** `userId1` (TEXT), `userId2` (TEXT), `status` (ENUM), `actionUserId` (TEXT, FK to `user.id`).
* **Constraint:** `CHECK (userId1 < userId2)` and `UNIQUE(userId1, userId2)`.
* **Simultaneous Requests:** 
  1. A requests B. App calculates `userId1 = MIN(A,B)`, `userId2 = MAX(A,B)`. Attempts insert with `actionUserId = A`.
  2. B requests A simultaneously. App attempts insert with `actionUserId = B`.
  3. Transaction 2 fails with Prisma code `P2002` (Unique constraint failed).
  4. App catches `P2002`, queries the existing row. Seeing `status = PENDING` and `actionUserId != B`, it recognizes a mutual request and immediately updates the row to `status = ACCEPTED`.

### Midnight Crossover (Proportional Split)
When a session completes, the application layer calculates the active duration. If the active intervals cross the user's local midnight, the application MUST execute a single Prisma transaction that:
1. Updates the `FocusSession` total duration.
2. Upserts `DailyContribution` for Date A, adding the pre-midnight seconds.
3. Upserts `DailyContribution` for Date B, adding the post-midnight seconds.
This guarantees the PRD's proportional split without polluting the database schema with partial-session records.

---

## 7. Required Prisma / PostgreSQL Changes

### Group Active Room Constraint
1. **Prisma Model Representation:** 
   The `Room` model simply defines `groupId` (UUID, nullable). **Do not** add `@@unique([groupId])`.
2. **PostgreSQL Migration SQL:** 
   Generate an empty migration (`prisma migrate dev --create-only`) and add:
   ```sql
   CREATE UNIQUE INDEX "Room_active_group_idx" 
   ON "Room"("groupId") 
   WHERE "closedAt" IS NULL;
   ```
3. **Application Handling:** 
   When a user creates a group room, the backend attempts to insert. If it catches a `P2002` unique constraint violation on `Room_active_group_idx`, it safely queries for the existing open room and returns it to the client.
4. **Pre-check Optimization:** 
   The application *should* still execute a pre-check (`findFirst` where `closedAt: null`) to avoid unnecessary transaction rollbacks under normal load, relying on the DB index only to catch concurrent race conditions safely.

---

## 8. Offline Sync Rules (Refined Tombstones)

Not all append-only data requires soft deletion. The finalized rules for synchronization deletion are:

| Entity | Mutable? | Deletable by User? | Tombstone (`deletedAt`) Required? | Reason |
| :--- | :--- | :--- | :--- | :--- |
| `Goal` | Yes | Yes | **YES** | A user can delete an active goal. Offline devices need to know to drop it. |
| `WaterEntry` | No | Yes (Undo) | **YES** | If a user deletes an already-synced water log, other devices must sync the deletion. |
| `MoodEntry` | No | No | **NO** | Immutable and non-deletable in the UI. Hard-delete on account deletion only. |
| `ActivityType` | Yes | No (Archive only) | **NO** | Archiving is just an update to `isArchived = true`. No soft delete needed. |

---

## 9. Session Event Rules (The Sequence Number Model)

To safely reconstruct offline elapsed time without trusting arbitrary client timestamps, the `SessionEvent` model is revised as follows:

1. **Source of Truth for Ordering:** 
   A client-generated integer `sequenceNumber`, starting at `1` for the `STARTED` event, incrementing by 1 per event.
2. **Source of Truth for Elapsed Duration:** 
   `clientTimestamp`. The duration is calculated by measuring the delta between `clientTimestamp` of `Sequence N` (e.g., STARTED) and `Sequence N+1` (e.g., PAUSED).
3. **Idempotency & Duplicates:** 
   `@@unique([sessionId, sequenceNumber])`. If a client retries sending an event payload, duplicates hit the unique constraint and are ignored.
4. **Validation (State Machine):** 
   The server rejects payloads where sequence transitions are invalid (e.g., PAUSED followed by PAUSED).
5. **Validation (Temporal Skew):** 
   The server enforces `clientTimestamp(N) <= clientTimestamp(N+1)`. Events cannot travel backward in time.
6. **Validation (Malicious Duration Cap):** 
   To prevent a modified client from claiming 10,000 hours of focus, the server strictly caps the calculated `totalFocusedSeconds` to a hard maximum of **24 hours per session**. If a session exceeds this, it is clamped or flagged as invalid.
7. **Prisma Representation:**
   ```prisma
   model SessionEvent {
     id              String   @id @default(uuid())
     sessionId       String
     eventType       SessionEventType
     sequenceNumber  Int
     clientTimestamp DateTime
     createdAt       DateTime @default(now()) // Server receipt time
     @@unique([sessionId, sequenceNumber])
   }
   ```

---

## 10. Things Explicitly Preserved From DATABASE_DESIGN.md

* **Last-Write-Wins (LWW) via `updatedAt`:** Continues to be the mechanism for mutable single-user settings (`Profile`, `Goal` updates).
* **Client-generated UUIDs (v4):** Required for seamless offline entity creation without ID translation overhead.
* **Separation of Profile and Better Auth User:** Prevents polluting the core identity table with application-specific settings.
* **Materialized `DailyContribution` Table:** Protects database CPU from catastrophic aggregation costs on calendar render.
* **Timestamps:** Strict adherence to `TIMESTAMPTZ` (UTC) for absolute time, and `DATE` for timezone-bound daily intervals.

---

## 11. Implementation Readiness

**Ready for Implementation.**

The database architecture has passed the final audit gate. The schema resolves offline state machine complexities, concurrent room races, directional social states, and complex time-boundary rules.

The engineering team is clear to proceed with generating the `schema.prisma` file.
