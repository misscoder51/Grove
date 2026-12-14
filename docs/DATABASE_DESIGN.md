# Grove — Database Design Specification

**Version:** 1.0
**Author:** Principal Database Architect
**Status:** Canonical — The Prisma schema must be implemented from this document.
**Dependencies:** Product Requirements Document, Software Architecture Document, Product Design Bible, UX Blueprint — all FINAL.

---

# Section 1 — Data Modeling Principles

## Normalization

The schema is normalized to **Third Normal Form (3NF)** as the default. Every fact is stored in exactly one place. Exceptions are documented individually with a performance justification.

## Intentional Denormalization

Denormalization is permitted in exactly two cases:

1. **Materialized aggregates** — The `DailyContribution` table stores pre-computed daily totals derived from `FocusSession` records. Scanning millions of session records to render a contribution calendar on every page load is unacceptable. The aggregate is maintained by background jobs and write-through updates.
2. **Snapshot fields** — `FocusSession` stores `activityName` as a snapshot of the activity label at session time. This prevents historical corruption when a user renames a custom activity.

Every denormalized field is explicitly marked as **DERIVED** in this document. Every derived field has a documented consistency mechanism.

## Foreign Keys

All relationships use explicit foreign keys. Prisma enforces referential integrity at the database level by default. No "soft" foreign keys (storing an ID without a constraint) are permitted.

## Nullable Fields

A field is nullable only when the absence of a value has genuine semantic meaning (e.g., `completedAt` is null while a session is in progress). Fields are never nullable simply because "we might not have the data yet." If a value is required for a record to be valid, it is `NOT NULL`.

## Immutable Records

The following records are **append-only and immutable** once created:
- `SessionEvent` — state transitions are historical facts.
- `MoodEntry` — a mood record represents how the user felt at a specific moment.
- `WaterEntry` — each log is a discrete event.
- `AuditLog` — audit records are tamper-proof by definition.
- `ChatMessage` — messages are not editable.

Immutable records are never updated. They may be deleted by retention policies or user account deletion.

## Soft Deletion

Soft deletion (`deletedAt` timestamp) is used for entities where:
- Data must remain visible briefly after deletion (e.g., notifications fading out).
- Cascading effects need time to propagate (e.g., user account deletion with a 72-hour grace period).
- Audit/compliance requires retaining the record temporarily.

Entities using soft deletion: `User` (via Better Auth), `Notification`, `Group`.

Hard deletion is used for everything else. Unnecessary soft deletes bloat tables and complicate every query with `WHERE deletedAt IS NULL`.

## Timestamps

Every table includes `createdAt` and `updatedAt` timestamps. Both are `TIMESTAMPTZ` stored in UTC. Prisma manages `updatedAt` via `@updatedAt`. The application never stores local timestamps as database truth.

## Data Retention

| Entity | Retention | Rationale |
|---|---|---|
| FocusSession | Indefinite | Core product value — lifetime progress tracking |
| SessionEvent | Indefinite | Required for accurate duration calculation |
| DailyContribution | Indefinite | Contribution calendar is the product's signature feature |
| ChatMessage | 24 hours | UX Blueprint mandates ephemeral chat (see Conflict Note below) |
| Notification | 30 days | Read notifications deleted after 7 days |
| AuditLog | 1 year | Security compliance |
| Device | Until revoked | Cleaned up on account deletion |
| Deleted accounts | Hard-deleted within 30 days | Privacy commitment |

> **Conflict Note — Chat Retention:** The UX Blueprint (S-22) states messages "auto-delete after 24 hours" and users are informed of this. The Architecture Document (§11) states "Retained for 90 days." **Resolution:** The UX Blueprint reflects the approved user-facing product behavior. The database design follows the UX Blueprint: 24-hour hard deletion via the nightly cleanup job. If compliance or abuse-moderation later requires retaining messages longer, a separate archived store can be introduced without changing the user-facing behavior.

---

# Section 2 — Domain Model

## Entities Stored in PostgreSQL

| Entity | Why It Exists | Lifecycle |
|---|---|---|
| `User` | Better Auth managed. Core identity. | Created on signup, soft-deleted on account deletion, hard-deleted after 30-day grace. |
| `Profile` | Extends Better Auth user with Grove-specific data. | 1:1 with User. Created on signup via auth hook. |
| `ActivityType` | Defines categories of focused work. | Seeded with built-ins. Users create custom types. Archivable. |
| `FocusSession` | Records each focus session. The primary source of truth for all progress. | Created on session start. Immutable after completion. |
| `SessionEvent` | Records state transitions within a session (start, pause, resume, complete). | Append-only. Immutable. |
| `Goal` | Tracks daily/weekly time targets per activity. | Created by user. Auto-completed when progress meets target. |
| `DailyContribution` | Pre-aggregated daily progress for the contribution calendar. | DERIVED. Maintained by background jobs + write-through. |
| `Friendship` | Records relationship between two users. | Created on request. Transitions through states. |
| `Block` | Records one user blocking another. | Created on block. Deleted on unblock. |
| `Group` | Study groups for collaborative accountability. | Created by user. Soft-deleted on disbandment. |
| `GroupMembership` | User's membership in a group. | Created on join. Deleted on leave/removal. |
| `Room` | Persistent record of a study room (1:1 or group). | Created when room is initiated. Closed when all leave. |
| `RoomParticipation` | Records who joined a room and when they left. | Created on join. Updated with `leftAt` on departure. |
| `ChatMessage` | Room-scoped text messages. | Append-only. Hard-deleted after 24 hours. |
| `Notification` | Persistent notification records. | Created by system. Soft-deleted after read + 7 days. Hard-deleted at 30 days. |
| `NotificationPreference` | Per-type notification settings. | 1:1 per user per notification type. |
| `MoodEntry` | User's mood log. | Append-only. Private. |
| `WaterEntry` | User's water intake log. | Append-only. |
| `WeeklyReport` | Snapshot of weekly analytics. | Created by weekly job. Immutable. |
| `Device` | Registered devices for push notifications. | Created on token registration. Deleted on revoke or account deletion. |
| `AuditLog` | Security-sensitive action records. | Append-only. Retained 1 year. |

## What Does NOT Belong in PostgreSQL

| Data | Where It Lives | Why |
|---|---|---|
| Online/offline presence | Redis (`presence:{userId}`) | Ephemeral. 90-second TTL heartbeat. Writing to PostgreSQL on every heartbeat would generate millions of unnecessary writes. |
| Active room connections | Redis (`room:{roomId}:participants`) | Ephemeral. Changes every time a socket connects/disconnects. No historical value. |
| Camera on/off state | Redis | Ephemeral real-time UI state. |
| WebRTC signaling data | Socket.IO events | Transient peer-to-peer negotiation. Never persisted. |
| Rate limiting counters | Redis (`rl:`) | Sliding window counters. No persistence needed. |
| Active timer tick | Client-side | The timer runs on the client. The server records events (start/pause/complete), not ticks. |
| Contribution grid cache | Redis (`cache:contributions:{userId}`) | Cached rendering of `DailyContribution` query results. TTL 5 min. |
| User streaks (current/longest) | Profile table (DERIVED) | Denormalized onto profile for fast reads. Updated by streak background job. |
| Unread notification count | Redis (`cache:unread:{userId}`) | Derived from Notification table. Cached for badge display. Invalidated on read. |

## Entities Evaluated and Rejected

| Candidate | Decision | Reasoning |
|---|---|---|
| `UserSettings` (separate table) | Rejected — fields live on `Profile` | Grove's settings are simple (timezone, water target, Pomodoro durations). A separate table would require a join on every authenticated request for a handful of fields. They belong on `Profile`. |
| `AnalyticsSnapshot` | Rejected — derive from source data | Analytics (best hours, best days, streaks) are computed from `FocusSession` and `DailyContribution`. Storing periodic snapshots would double the data without benefit. Redis caches the computed result for 15 minutes. The exception is `WeeklyReport`, which IS a stored snapshot because it represents a point-in-time summary the user can review historically. |
| `UserPresence` (PostgreSQL) | Rejected — Redis only | Presence changes too frequently for a relational store. |
| `SyncMetadata` (separate table) | Rejected — use `updatedAt` on each entity | The LWW strategy uses per-record `updatedAt` timestamps. A separate sync metadata table would duplicate this information. Clients use `updatedAt` as the sync cursor. |
| `PrivacySettings` (separate table) | Rejected — fields live on `Profile` | Four boolean/enum fields. A separate table is unnecessary indirection. |

---

# Section 3 — Users and Identity

## Better Auth Tables (Managed Externally)

Better Auth manages four tables. These are defined in Better Auth's Prisma schema and must not be modified:

| Table | Key Fields | Notes |
|---|---|---|
| `user` | `id`, `name`, `email`, `emailVerified`, `image`, `createdAt`, `updatedAt` | The canonical user identity. Grove's `Profile` references this via FK. |
| `session` | `id`, `userId`, `token`, `expiresAt`, `ipAddress`, `userAgent` | Auth sessions (not focus sessions). |
| `account` | `id`, `userId`, `providerId`, `accountId` | OAuth provider links (future: Google, Apple). |
| `verification` | `id`, `identifier`, `value`, `expiresAt` | Email verification, password reset tokens. |

**Critical constraint:** Grove application code references Better Auth's `user.id` as the foreign key for all user-owned data. The `user` table is the source of truth for identity. Grove does NOT maintain a separate `User` table.

## Profile Model

`Profile` extends the Better Auth `user` with Grove-specific data. It has a strict 1:1 relationship with `user`.

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `userId` | `TEXT` | No | — | FK → `user.id`. Unique. |
| `displayName` | `TEXT` | No | — | User-facing name (synced from Better Auth `user.name` on creation, independently editable thereafter). |
| `avatarUrl` | `TEXT` | Yes | `null` | Cloudinary URL. Null = default avatar. |
| `timezone` | `TEXT` | No | `'UTC'` | IANA timezone identifier (e.g., `America/New_York`). |
| `waterDailyTarget` | `INTEGER` | No | `8` | Glasses per day. |
| `pomodoroDuration` | `INTEGER` | No | `1500` | Focus interval in seconds (default 25 min). |
| `pomodoroBreak` | `INTEGER` | No | `300` | Break interval in seconds (default 5 min). |
| `pomodoroLongBreak` | `INTEGER` | No | `900` | Long break in seconds (default 15 min). |
| `focusDetectionEnabled` | `BOOLEAN` | No | `false` | Opt-in focus detection. |
| `onboardingCompleted` | `BOOLEAN` | No | `false` | Whether onboarding has been dismissed. |
| `currentStreak` | `INTEGER` | No | `0` | DERIVED. Days of consecutive goal completion. Updated by streak job. |
| `longestStreak` | `INTEGER` | No | `0` | DERIVED. All-time longest streak. Updated by streak job. |
| `privacyActivityStatus` | `ENUM` | No | `FRIENDS_ONLY` | Who can see activity status. Values: `EVERYONE`, `FRIENDS_ONLY`, `NOBODY`. |
| `privacyContributions` | `ENUM` | No | `FRIENDS_ONLY` | Who can see contribution grid. |
| `privacyStreak` | `ENUM` | No | `FRIENDS_ONLY` | Who can see streak count. |
| `quietHoursEnabled` | `BOOLEAN` | No | `false` | |
| `quietHoursStart` | `TIME` | Yes | `null` | Start of quiet hours (local time, e.g., `22:00`). |
| `quietHoursEnd` | `TIME` | Yes | `null` | End of quiet hours (local time, e.g., `08:00`). |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |
| `updatedAt` | `TIMESTAMPTZ` | No | `now()` | |

**Why not a separate `UserSettings` or `PrivacySettings` table?** The Profile contains approximately 20 fields. Splitting them across 3 tables (Profile, Settings, Privacy) would require 3 joins on every authenticated request and introduce complexity without benefit. When the profile grows beyond ~30 fields, reassess.

---

# Section 4 — Friendship Model

## Design Decision: Single-Row Relationships

Each relationship between two users is stored as **one row** with a `requesterId` (who initiated) and an `addresseeId` (who received). This is preferred over the two-row approach (one row per direction) because:

1. Grove's social layer is intentionally minimal — this is not a social network with asymmetric follows.
2. Consistency is guaranteed — there is no risk of two rows getting out of sync.
3. The constraint `CHECK (requesterId < addresseeId OR status = 'PENDING')` can enforce uniqueness without allowing duplicate relationships.

**Trade-off acknowledged:** Queries like "get all friends of user X" require `WHERE requesterId = X OR addresseeId = X`, which uses a union of two index scans. This is acceptable for Grove's scale (users will have tens to low hundreds of friends, not millions).

## Friendship Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `requesterId` | `TEXT` | No | — | FK → `user.id`. Who sent the request. |
| `addresseeId` | `TEXT` | No | — | FK → `user.id`. Who received the request. |
| `status` | `ENUM` | No | `PENDING` | Values: `PENDING`, `ACCEPTED`, `DECLINED` |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | When the request was sent. |
| `updatedAt` | `TIMESTAMPTZ` | No | `now()` | When the status last changed. |

**Constraints:**
- `UNIQUE(requesterId, addresseeId)` — prevents duplicate requests.
- `CHECK(requesterId != addresseeId)` — prevents self-friendship.

**On acceptance:** The status changes to `ACCEPTED`. The `requesterId`/`addresseeId` distinction becomes irrelevant for query purposes — both are equal friends.

**On decline:** The status changes to `DECLINED`. The requester may send a new request in the future (the old row can be deleted or updated back to `PENDING`). Decision: delete the `DECLINED` row after 30 days to allow re-requesting.

## Block Table (Separate)

Blocking is separated from friendship because:
- Blocking can occur between users who were never friends.
- Blocking is directional (A blocks B, but B has not blocked A).
- Unblocking should not restore a previous friendship — that requires a new friend request.

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `blockerId` | `TEXT` | No | — | FK → `user.id`. |
| `blockedId` | `TEXT` | No | — | FK → `user.id`. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |

**Constraints:**
- `UNIQUE(blockerId, blockedId)` — cannot block the same person twice.
- `CHECK(blockerId != blockedId)` — cannot self-block.

**Effect of blocking:** When A blocks B, any existing `Friendship` row between them is deleted in the same transaction. B cannot send new friend requests to A. A does not appear in B's search results. B does not appear in A's friend activity.

---

# Section 5 — Activities

## Built-In vs. Custom

Built-in activity types (WORK, STUDY, CODE, READ) **are database records** seeded during migration, not application constants. Reasons:

1. Sessions reference `activityTypeId` via FK — this is cleaner than storing a string enum.
2. Custom activities use the same table, so all queries and analytics work uniformly.
3. If a future version adds more built-in types, it is a data migration, not a code change.

## ActivityType Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `userId` | `TEXT` | Yes | `null` | FK → `user.id`. Null = built-in (shared). Non-null = custom (user-specific). |
| `name` | `TEXT` | No | — | Display name. E.g., "Study", "Coding", "Piano Practice". |
| `icon` | `TEXT` | No | `'default'` | Icon identifier. Built-ins have predefined icons. Custom can use a default. |
| `isBuiltIn` | `BOOLEAN` | No | `false` | Distinguishes system types from user-created. |
| `isArchived` | `BOOLEAN` | No | `false` | Archived activities are hidden from selectors but remain in historical data. |
| `sortOrder` | `INTEGER` | No | `0` | User-controllable display ordering. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |
| `updatedAt` | `TIMESTAMPTZ` | No | `now()` | |

**Constraints:**
- Built-in types: `userId IS NULL AND isBuiltIn = true`.
- Custom types: `userId IS NOT NULL AND isBuiltIn = false`.
- `UNIQUE(userId, name)` where `userId IS NOT NULL` — prevents a user from creating two activities with the same name.

**Renaming:** Users can rename custom activities. Historical sessions retain the original name via the snapshot field `FocusSession.activityName`. Analytics group by `activityTypeId` (not name), so renaming does not break grouping.

**Deletion:** Custom activities can only be archived, not deleted, if sessions reference them. Archiving hides the activity from the selector but preserves FK integrity. If no sessions reference it, hard deletion is permitted.

---

# Section 6 — Focus Sessions

## Design Philosophy

The session model is built around **explicit state transitions and reliable timestamps**, not incremental counters. The elapsed duration is derived from `SessionEvent` records, ensuring accuracy even when:
- The app is killed and restarted.
- The device sleeps for hours.
- The user switches devices.
- The device clock changes (DST, timezone travel).

## FocusSession Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key. Client may supply this (for offline creation). |
| `userId` | `TEXT` | No | — | FK → `user.id`. Owner. |
| `activityTypeId` | `UUID` | No | — | FK → `ActivityType.id`. |
| `activityName` | `TEXT` | No | — | **SNAPSHOT.** Activity name at session start. Immune to future renames. |
| `timerMode` | `ENUM` | No | — | Values: `POMODORO`, `STOPWATCH`, `COUNTDOWN`. |
| `targetDurationSeconds` | `INTEGER` | Yes | `null` | For COUNTDOWN and POMODORO. Null for STOPWATCH. |
| `status` | `ENUM` | No | `ACTIVE` | Values: `ACTIVE`, `PAUSED`, `COMPLETED`, `CANCELLED`, `ABANDONED`. |
| `roomId` | `UUID` | Yes | `null` | FK → `Room.id`. Null if solo session. |
| `goalId` | `UUID` | Yes | `null` | FK → `Goal.id`. The goal this session contributes to (if any). |
| `deviceId` | `UUID` | Yes | `null` | FK → `Device.id`. Which device started the session. |
| `startedAt` | `TIMESTAMPTZ` | No | — | When the session was initiated. |
| `completedAt` | `TIMESTAMPTZ` | Yes | `null` | When the session ended (completed, cancelled, or abandoned). Null while active/paused. |
| `totalFocusedSeconds` | `INTEGER` | No | `0` | **DERIVED.** Sum of active intervals from SessionEvent. Updated on session completion. Stored for query performance (avoids recalculating from events on every analytics query). |
| `clientTimezone` | `TEXT` | No | — | User's IANA timezone at session start. Used for contribution calendar date assignment. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |
| `updatedAt` | `TIMESTAMPTZ` | No | `now()` | |

**Status Transitions:**
```
ACTIVE → PAUSED → ACTIVE → ... → COMPLETED
ACTIVE → CANCELLED (user discards without saving)
ACTIVE/PAUSED → ABANDONED (detected by cleanup job: no events for >4 hours)
```

**`totalFocusedSeconds` consistency:** This field is computed from `SessionEvent` records when the session transitions to `COMPLETED`. It is the sum of all active intervals. If a session is `ACTIVE` or `PAUSED`, this field may be stale — the authoritative value is always derivable from events. The cleanup job periodically recalculates any mismatches for completed sessions.

---

# Section 7 — Session Events

## Why an Event Table

A separate `SessionEvent` table is necessary because:

1. **Accuracy.** Duration cannot be reliably calculated from `startedAt` and `completedAt` alone if the user paused multiple times.
2. **Analytics.** Events enable insights like "average number of pauses per session" and "time of day when pauses occur."
3. **Resilience.** If the app crashes, the last known event provides a recovery point. On restart, the app can calculate elapsed time from `STARTED` through all `PAUSED`/`RESUMED` events to now.
4. **Pomodoro tracking.** Focus/break transitions are recorded as events.

## SessionEvent Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `sessionId` | `UUID` | No | — | FK → `FocusSession.id`. |
| `eventType` | `ENUM` | No | — | Values: `STARTED`, `PAUSED`, `RESUMED`, `BREAK_STARTED`, `BREAK_ENDED`, `COMPLETED`, `CANCELLED`, `ABANDONED`. |
| `timestamp` | `TIMESTAMPTZ` | No | — | Server-assigned timestamp of the event. |
| `clientTimestamp` | `TIMESTAMPTZ` | No | — | Client-reported timestamp. Used for offline sync ordering. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |

**Immutability:** Session events are append-only. They are never updated or deleted (except by account deletion or the abandoned-session cleanup job).

**Ordering:** Events within a session are ordered by `timestamp`. The `clientTimestamp` is stored for conflict detection but `timestamp` (server-assigned) is authoritative for calculations.

**Idempotency:** The combination `(sessionId, eventType, clientTimestamp)` has a unique constraint. If the client replays the same event (e.g., network retry after timeout), the second insert is rejected without error.

## Duration Calculation Algorithm

```
activeSeconds = 0
lastActiveTimestamp = null

for each event in session ordered by timestamp:
  if event.type is STARTED or RESUMED or BREAK_ENDED:
    lastActiveTimestamp = event.timestamp
  if event.type is PAUSED or BREAK_STARTED or COMPLETED or CANCELLED:
    if lastActiveTimestamp is not null:
      activeSeconds += (event.timestamp - lastActiveTimestamp) in seconds
      lastActiveTimestamp = null

totalFocusedSeconds = activeSeconds
```

Break intervals (BREAK_STARTED → BREAK_ENDED) are excluded from the total.

---

# Section 8 — Goals

## Goal Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `userId` | `TEXT` | No | — | FK → `user.id`. |
| `activityTypeId` | `UUID` | No | — | FK → `ActivityType.id`. |
| `period` | `ENUM` | No | — | Values: `DAILY`, `WEEKLY`. |
| `targetDurationSeconds` | `INTEGER` | No | — | E.g., 10800 for "3 hours." |
| `startDate` | `DATE` | No | — | The calendar date (in user timezone) when this goal begins. |
| `endDate` | `DATE` | No | — | The calendar date (in user timezone) when this goal expires. For DAILY: same as startDate. For WEEKLY: startDate + 6 days. |
| `status` | `ENUM` | No | `ACTIVE` | Values: `ACTIVE`, `COMPLETED`, `CANCELLED`. |
| `completedAt` | `TIMESTAMPTZ` | Yes | `null` | Timestamp when auto-completed. Null while active. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |
| `updatedAt` | `TIMESTAMPTZ` | No | `now()` | |

**Goal completion is automatic.** When a session completes, the service checks if the user's cumulative focused time for the goal's activity type within the `[startDate, endDate]` range (in user timezone) meets or exceeds `targetDurationSeconds`. If so, the goal's status transitions to `COMPLETED` and `completedAt` is set.

**Progress is derived, not stored.** A goal's progress percentage is calculated at query time:
```
progress = SUM(focusSession.totalFocusedSeconds
  WHERE activityTypeId = goal.activityTypeId
  AND sessionDate BETWEEN goal.startDate AND goal.endDate)
  / goal.targetDurationSeconds
```

This avoids a stored counter that could drift from the source of truth.

**Timezone handling:** `startDate` and `endDate` are `DATE` types (not timestamps). They represent calendar dates in the user's timezone. A goal with `startDate = 2026-08-19` means "August 19th in the user's timezone." The query layer converts this to a UTC timestamp range using the user's `Profile.timezone` when filtering sessions.

---

# Section 9 — Contribution Calendar

## DailyContribution Table (Materialized Aggregate)

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `userId` | `TEXT` | No | — | FK → `user.id`. |
| `date` | `DATE` | No | — | Calendar date in user's timezone. |
| `totalFocusedSeconds` | `INTEGER` | No | `0` | DERIVED. Sum of all session focus time on this date. |
| `goalCompleted` | `BOOLEAN` | No | `false` | DERIVED. Whether any daily goal was completed on this date. |
| `sessionsCount` | `INTEGER` | No | `0` | DERIVED. Number of sessions on this date. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |
| `updatedAt` | `TIMESTAMPTZ` | No | `now()` | |

**Constraints:**
- `UNIQUE(userId, date)` — one row per user per day.

**Intensity levels** (computed by the application layer, not stored):
- Level 0: `totalFocusedSeconds = 0`
- Level 1: 1–1799 seconds (< 30 min)
- Level 2: 1800–3599 seconds (30–59 min)
- Level 3: 3600–7199 seconds (1–2 hours)
- Level 4: ≥ 7200 seconds (2+ hours) OR `goalCompleted = true`

Intensity levels are not stored because the thresholds may be adjusted. Computing them from `totalFocusedSeconds` at render time is trivial.

**Maintenance:**
1. **Write-through:** When a session completes, the service upserts the `DailyContribution` row for the session's date (using the user's timezone to determine the date).
2. **Nightly reconciliation:** The streak background job recalculates `DailyContribution` rows for the previous 7 days to fix any drift (e.g., a missed write-through due to a server error).
3. **Full rebuild:** An admin command can rebuild a user's entire contribution history from `FocusSession` records. This is an emergency recovery tool, not a regular operation.

**Streak calculation:** The streak job queries `DailyContribution` for the user, ordered by `date DESC`, and counts consecutive days where `goalCompleted = true` OR `totalFocusedSeconds > 0` (configurable). It writes the result to `Profile.currentStreak` and updates `Profile.longestStreak` if exceeded.

---

# Section 10 — Mood

## MoodEntry Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `userId` | `TEXT` | No | — | FK → `user.id`. |
| `value` | `ENUM` | No | — | Values: `DRAINED`, `LOW`, `STEADY`, `GOOD`, `ENERGIZED`. |
| `sessionId` | `UUID` | Yes | `null` | FK → `FocusSession.id`. If logged after a session, links to that session. |
| `date` | `DATE` | No | — | Calendar date in user's timezone. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |

**Multiple entries per day are allowed.** Users may log mood multiple times — after each session, for example. Analytics can show mood trends over time using the date field.

**Mood is strictly private.** The UX Blueprint explicitly states: "Only you can see this." Privacy is enforced at the query layer — no endpoint exposes another user's mood data, regardless of friendship status.

**Immutable.** Mood entries cannot be edited. If a user wants to correct a mood, they create a new entry. This maintains the integrity of the emotional timeline.

---

# Section 11 — Water

## WaterEntry Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `userId` | `TEXT` | No | — | FK → `user.id`. |
| `amountMl` | `INTEGER` | No | `250` | Milliliters. Default glass = 250ml. |
| `date` | `DATE` | No | — | Calendar date in user's timezone. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |

**Design choice: Individual entries vs. daily total.** Individual entries are stored rather than a daily counter because:
1. Users can undo individual logs (delete the entry).
2. Analytics can show hydration timing patterns.
3. Append-only entries have no conflict in offline sync.

A daily total is derived: `SUM(amountMl) WHERE userId = X AND date = Y`.

---

# Section 12 — Groups

## Group Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `name` | `TEXT` | No | — | Max 40 characters. |
| `description` | `TEXT` | Yes | `null` | Max 200 characters. |
| `createdBy` | `TEXT` | No | — | FK → `user.id`. The creator/owner. |
| `maxMembers` | `INTEGER` | No | `12` | Per the UX Blueprint. |
| `deletedAt` | `TIMESTAMPTZ` | Yes | `null` | Soft deletion. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |
| `updatedAt` | `TIMESTAMPTZ` | No | `now()` | |

## GroupMembership Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `groupId` | `UUID` | No | — | FK → `Group.id`. |
| `userId` | `TEXT` | No | — | FK → `user.id`. |
| `role` | `ENUM` | No | `MEMBER` | Values: `OWNER`, `MEMBER`. |
| `joinedAt` | `TIMESTAMPTZ` | No | `now()` | |

**Constraints:**
- `UNIQUE(groupId, userId)` — a user cannot join the same group twice.
- `CHECK` enforced at application level: membership count ≤ `Group.maxMembers`.

**Roles:** Only `OWNER` and `MEMBER`. The owner can edit group details, invite members, and remove members. Members can only leave. Moderator/admin roles are not introduced — they are not required by the current product specification.

**Ownership transfer:** If the owner leaves, ownership is transferred to the longest-standing member. If the last member leaves, the group is soft-deleted.

---

# Section 13 — Study Rooms

## Room Table (Persistent)

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `type` | `ENUM` | No | — | Values: `ONE_TO_ONE`, `GROUP`. |
| `groupId` | `UUID` | Yes | `null` | FK → `Group.id`. Non-null for GROUP rooms. Null for ONE_TO_ONE. |
| `createdBy` | `TEXT` | No | — | FK → `user.id`. Who initiated the room. |
| `closedAt` | `TIMESTAMPTZ` | Yes | `null` | When the room was closed (all participants left). Null while active. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |

**Group rooms:** A group has at most one active room at a time. The constraint is enforced at the application level: before creating a new group room, check if an open one exists (where `groupId = X AND closedAt IS NULL`).

**One-to-one rooms:** Created when one friend invites another to focus. Closed when both participants leave. A new invite creates a new room — rooms are not reused.

## RoomParticipation Table (Persistent)

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `roomId` | `UUID` | No | — | FK → `Room.id`. |
| `userId` | `TEXT` | No | — | FK → `user.id`. |
| `joinedAt` | `TIMESTAMPTZ` | No | `now()` | |
| `leftAt` | `TIMESTAMPTZ` | Yes | `null` | Null while in the room. Set when user leaves. |

This table provides: room history for analytics ("you spent X hours in study rooms this week"), chat access verification (only show messages from periods the user was present), and session association (the session's `roomId` links it to the room, and participation records verify the user was actually in the room).

**Ephemeral real-time state** (who is currently connected, camera status) lives exclusively in Redis. Writing camera toggles to PostgreSQL would be nonsensical.

---

# Section 14 — Chat

## ChatMessage Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `roomId` | `UUID` | No | — | FK → `Room.id`. Chat is room-scoped. |
| `senderId` | `TEXT` | No | — | FK → `user.id`. |
| `content` | `TEXT` | No | — | Plain text. Max 280 characters (per UX Blueprint). |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |

**No separate `Conversation` entity.** The room IS the conversation context. Querying messages for a room is a simple `WHERE roomId = X ORDER BY createdAt`.

**No read state.** The UX Blueprint does not specify read receipts or per-message read tracking. Messages auto-delete after 24 hours. Tracking read state for ephemeral messages is unnecessary complexity.

**Pagination:** Cursor-based using `createdAt` + `id` as the cursor (to handle messages with identical timestamps). The query loads the most recent N messages, then pages backward. This is the natural chat pagination pattern.

**Deletion:** The nightly cleanup job hard-deletes all messages where `createdAt < NOW() - INTERVAL '24 hours'`. No soft deletion for chat — the product promise is that messages disappear.

---

# Section 15 — Notifications

## Notification Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `userId` | `TEXT` | No | — | FK → `user.id`. Recipient. |
| `type` | `ENUM` | No | — | Values: `FRIEND_REQUEST`, `FRIEND_ACCEPTED`, `SESSION_INVITE`, `GOAL_REMINDER`, `STREAK_WARNING`, `WEEKLY_REPORT`, `SYSTEM`. |
| `title` | `TEXT` | No | — | Notification heading. |
| `body` | `TEXT` | No | — | Notification body text. |
| `data` | `JSONB` | Yes | `null` | Type-specific metadata: `{ "friendId": "..." }` or `{ "roomId": "..." }`. Used by the client for navigation on tap. |
| `read` | `BOOLEAN` | No | `false` | |
| `readAt` | `TIMESTAMPTZ` | Yes | `null` | |
| `deletedAt` | `TIMESTAMPTZ` | Yes | `null` | Soft deletion. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |

**JSONB for `data`:** This is the one intentional use of JSONB. Notification metadata varies by type (a friend request notification contains a friendId, a session invite contains a roomId). Modeling each notification type as a separate table or using polymorphic relations would be excessive for what is essentially a bag of navigation parameters. The JSONB is never queried by its contents — only by `userId`, `type`, `read`, and `createdAt`.

**Deduplication:** For idempotent notifications (e.g., "goal reminder"), the service checks for an existing unread notification of the same type for the same user within the last hour before creating a new one. This is enforced at the application level, not via a database constraint, because the deduplication window varies by notification type.

## NotificationPreference Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `userId` | `TEXT` | No | — | FK → `user.id`. |
| `type` | `ENUM` | No | — | Same enum as Notification.type. |
| `enabled` | `BOOLEAN` | No | `true` | |

**Constraints:**
- `UNIQUE(userId, type)` — one preference per notification type per user.

**Quiet hours** are stored on `Profile`, not here, because they apply globally to all notification types.

## Device Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `userId` | `TEXT` | No | — | FK → `user.id`. |
| `platform` | `ENUM` | No | — | Values: `IOS`, `ANDROID`, `WEB`. |
| `pushToken` | `TEXT` | Yes | `null` | Expo push token. Null for web devices. |
| `deviceName` | `TEXT` | Yes | `null` | Human-readable name (e.g., "iPhone 16 Pro"). |
| `appVersion` | `TEXT` | Yes | `null` | |
| `lastActiveAt` | `TIMESTAMPTZ` | No | `now()` | Updated on each API request from this device. |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |

**Constraints:**
- `UNIQUE(userId, pushToken)` where `pushToken IS NOT NULL` — prevents duplicate token registration.

---

# Section 16 — Privacy

Privacy is enforced through three mechanisms:

1. **Profile privacy fields** (`privacyActivityStatus`, `privacyContributions`, `privacyStreak`) — determine what friends and strangers can see.
2. **Friendship verification** — social features require an `ACCEPTED` friendship. The `FriendshipGuard` checks this before returning data.
3. **Data isolation** — mood and water data is never exposed via any API endpoint that accepts another user's ID. These are strictly owner-only.

**No separate privacy table.** Three enum fields on `Profile` are sufficient. This decision is revisited if privacy controls expand beyond 5–6 fields.

---

# Section 17 — Devices

Covered in Section 15 (Device table). No additional tables needed.

The "Connected Devices" UX screen (S-33) queries `Device WHERE userId = X`. The "Log Out" button on a device deletes the Better Auth `session` record associated with that device AND deletes the `Device` record.

---

# Section 18 — Offline Synchronization

## Per-Domain Conflict Strategy

| Domain | Conflict Type | Strategy | Rationale |
|---|---|---|---|
| **FocusSession** | Append-only creation | No conflict possible | Each session is a new record with a unique client-generated UUID. Two devices cannot create the same session. |
| **SessionEvent** | Append-only | No conflict possible | Events are idempotent via `UNIQUE(sessionId, eventType, clientTimestamp)`. Duplicate replays are silently ignored. |
| **Goal** | Update (status, target) | Last-Write-Wins by `clientTimestamp` | A user editing a goal from two devices simultaneously is rare. LWW is acceptable. |
| **Profile** | Update | Last-Write-Wins by `clientTimestamp` | Single-user-owned. Low conflict probability. |
| **MoodEntry** | Append-only | No conflict possible | Each entry is a new record. |
| **WaterEntry** | Append-only | No conflict possible | Each entry is a new record. |
| **Friendship** | State transition | Server-authoritative | Friend request acceptance must be consistent. The server is the source of truth. Offline acceptance is not supported — the user must be online for social actions. |
| **ChatMessage** | Append-only | No conflict possible | Each message is a new record. Chat requires connectivity anyway. |
| **Notification** | Read state update | Last-Write-Wins | Marking a notification as read from two devices simultaneously is harmless — both writes have the same effect. |

## Client-Generated IDs

Entities created offline use **client-generated UUIDs (v4)**. The server accepts the client's UUID as the primary key. This prevents the client from needing to map temporary local IDs to server-assigned IDs after sync.

**Risk:** UUID collision. The probability of a v4 UUID collision is approximately 1 in 2^122. This is acceptable.

## Sync Cursor

The client tracks the timestamp of the last successful sync. On reconnection, it requests all records where `updatedAt > lastSyncTimestamp`. The server returns all modified records. The client applies them to its local cache, with LWW resolving any conflicts.

This is implemented via TanStack Query's `staleTime` and background refetch, not a custom sync protocol. The `updatedAt` field on each entity serves as the implicit sync cursor.

---

# Section 19 — Audit Logging

## AuditLog Table

| Field | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary key |
| `userId` | `TEXT` | No | — | FK → `user.id`. Who performed the action. |
| `action` | `TEXT` | No | — | Action identifier (see below). |
| `targetType` | `TEXT` | Yes | `null` | Entity type affected (e.g., "User", "Group"). |
| `targetId` | `TEXT` | Yes | `null` | ID of the affected entity. |
| `metadata` | `JSONB` | Yes | `null` | Additional context (e.g., `{ "previousEmail": "..." }`). |
| `ipAddress` | `TEXT` | Yes | `null` | |
| `createdAt` | `TIMESTAMPTZ` | No | `now()` | |

**Audited actions:**
- `ACCOUNT_DELETION_REQUESTED`
- `ACCOUNT_DELETION_CANCELLED`
- `ACCOUNT_DELETED`
- `PASSWORD_CHANGED`
- `EMAIL_CHANGED`
- `PRIVACY_SETTINGS_CHANGED`
- `USER_BLOCKED`
- `USER_UNBLOCKED`
- `GROUP_OWNERSHIP_TRANSFERRED`
- `DEVICE_REVOKED`

**Not audited:** Session starts, goal creations, water logs, mood logs. These are product data, not security events.

**Retention:** 1 year. Hard-deleted after 1 year by the cleanup job.

---

# Section 20 — Soft Deletes

| Entity | Deletion Type | Reasoning |
|---|---|---|
| User (Better Auth) | Soft → Hard (30 days) | 72-hour grace period for cancellation. Full hard deletion after 30 days. |
| Profile | Hard (cascades from User) | Deleted when User is hard-deleted. |
| FocusSession | Hard (cascades from User) | |
| SessionEvent | Hard (cascades from Session) | |
| Goal | Hard (cascades from User) | |
| DailyContribution | Hard (cascades from User) | |
| Friendship | Hard | Removing a friend deletes the row immediately. |
| Block | Hard | Unblocking deletes the row. |
| Group | Soft | Soft deletion preserves the group name in any references. Hard-deleted after 90 days. |
| GroupMembership | Hard | Leaving a group deletes the membership row. |
| Room | Hard-closed (`closedAt` set) | Rooms are not deleted — they are closed. Historical rooms remain for analytics. |
| ChatMessage | Hard (24-hour TTL) | |
| Notification | Soft → Hard (30 days) | |
| MoodEntry | Hard (cascades from User) | |
| WaterEntry | Hard (cascades from User) | |
| WeeklyReport | Hard (cascades from User) | |
| Device | Hard | Revoking a device deletes the record. |
| AuditLog | Hard (1-year TTL) | |

## Account Deletion Cascade

When a user account is hard-deleted (after the 30-day grace period):

1. Delete all `FocusSession` and `SessionEvent` records (cascaded).
2. Delete all `Goal`, `DailyContribution` records.
3. Delete all `MoodEntry`, `WaterEntry` records.
4. Delete all `WeeklyReport` records.
5. Delete all `Notification`, `NotificationPreference` records.
6. Delete all `Device` records.
7. Delete all `Friendship` and `Block` rows where the user is either party.
8. Remove the user from all `GroupMembership` records (transfer ownership first if owner).
9. Delete all `ChatMessage` records where `senderId = user.id`.
10. Delete the `Profile` record.
11. Delete the Better Auth `user`, `session`, `account` records.
12. Retain `AuditLog` entries for the deletion event itself (anonymized: `userId` set to `[DELETED]`).

This is executed as a background job, not in a single transaction, because it may touch millions of rows. The job processes tables sequentially.

---

# Section 21 — Indexing

## Index Specification

| Table | Index | Columns | Type | Query Pattern |
|---|---|---|---|---|
| `Profile` | PK | `id` | Unique | — |
| `Profile` | UQ | `userId` | Unique | Lookup profile by auth user ID |
| `Friendship` | PK | `id` | Unique | — |
| `Friendship` | IDX | `requesterId, status` | Composite | "My sent requests" / "My friends" |
| `Friendship` | IDX | `addresseeId, status` | Composite | "Requests I received" / "My friends" |
| `Block` | UQ | `blockerId, blockedId` | Unique | Prevent duplicate blocks |
| `Block` | IDX | `blockedId` | Single | "Am I blocked by this user?" |
| `ActivityType` | IDX | `userId, isArchived` | Composite | "My active activity types" |
| `FocusSession` | PK | `id` | Unique | — |
| `FocusSession` | IDX | `userId, startedAt` | Composite | Sessions by date (contribution calendar, history) |
| `FocusSession` | IDX | `userId, activityTypeId, startedAt` | Composite | Goal progress calculation |
| `FocusSession` | IDX | `userId, status` | Composite | Active/paused session lookup |
| `FocusSession` | IDX | `roomId` | Single | Room-associated sessions |
| `FocusSession` | IDX | `goalId` | Single | Sessions contributing to a goal |
| `SessionEvent` | PK | `id` | Unique | — |
| `SessionEvent` | IDX | `sessionId, timestamp` | Composite | Events for a session, ordered |
| `SessionEvent` | UQ | `sessionId, eventType, clientTimestamp` | Unique | Idempotency check |
| `Goal` | PK | `id` | Unique | — |
| `Goal` | IDX | `userId, period, startDate` | Composite | "My goals this week" |
| `Goal` | IDX | `userId, status, endDate` | Composite | Active goals expiring soon |
| `DailyContribution` | UQ | `userId, date` | Unique | One row per user per day |
| `DailyContribution` | IDX | `userId, date` covering `totalFocusedSeconds, goalCompleted` | Composite | Contribution calendar query (365 days) |
| `Group` | PK | `id` | Unique | — |
| `GroupMembership` | UQ | `groupId, userId` | Unique | Prevent double membership |
| `GroupMembership` | IDX | `userId` | Single | "My groups" |
| `Room` | PK | `id` | Unique | — |
| `Room` | IDX | `groupId, closedAt` | Composite (partial: `closedAt IS NULL`) | "Active room for this group" |
| `RoomParticipation` | IDX | `roomId, leftAt` | Composite (partial: `leftAt IS NULL`) | "Current participants in room" |
| `RoomParticipation` | IDX | `userId, joinedAt` | Composite | "My room history" |
| `ChatMessage` | PK | `id` | Unique | — |
| `ChatMessage` | IDX | `roomId, createdAt` | Composite | Chat pagination (most recent first) |
| `ChatMessage` | IDX | `createdAt` | Single | Cleanup job (WHERE createdAt < threshold) |
| `Notification` | PK | `id` | Unique | — |
| `Notification` | IDX | `userId, read, createdAt` | Composite | Unread notifications, notification list |
| `Notification` | IDX | `userId, type, createdAt` | Composite | Deduplication check |
| `NotificationPreference` | UQ | `userId, type` | Unique | Preference lookup |
| `MoodEntry` | IDX | `userId, date` | Composite | Mood history, daily mood |
| `WaterEntry` | IDX | `userId, date` | Composite | Daily water total |
| `WeeklyReport` | IDX | `userId, weekStartDate` | Composite | Report history |
| `Device` | IDX | `userId` | Single | "My devices" |
| `Device` | UQ | `userId, pushToken` | Unique (partial: `pushToken IS NOT NULL`) | Prevent duplicate tokens |
| `AuditLog` | IDX | `userId, createdAt` | Composite | Audit history |
| `AuditLog` | IDX | `createdAt` | Single | Retention cleanup |

---

# Section 22 — Constraints

| Table | Constraint | Type | Purpose |
|---|---|---|---|
| `Friendship` | `requesterId != addresseeId` | CHECK | No self-friendship |
| `Block` | `blockerId != blockedId` | CHECK | No self-blocking |
| `FocusSession` | `targetDurationSeconds > 0` | CHECK | Duration must be positive (when present) |
| `FocusSession` | `completedAt >= startedAt` | CHECK | Temporal sanity (when completedAt is set) |
| `Goal` | `targetDurationSeconds > 0` | CHECK | Duration must be positive |
| `Goal` | `endDate >= startDate` | CHECK | Date range sanity |
| `DailyContribution` | `totalFocusedSeconds >= 0` | CHECK | Non-negative |
| `ChatMessage` | `LENGTH(content) <= 280` | CHECK | Max message length |
| `Profile` | `waterDailyTarget > 0` | CHECK | Must be positive |
| `Profile` | `pomodoroDuration > 0` | CHECK | Must be positive |
| `GroupMembership` | via trigger or app layer | — | Membership count ≤ `Group.maxMembers` |

**All foreign keys** use `ON DELETE CASCADE` except:
- `FocusSession.activityTypeId` → `ActivityType.id`: Uses `ON DELETE RESTRICT`. Deleting an activity type that has sessions is prohibited.
- `FocusSession.goalId` → `Goal.id`: Uses `ON DELETE SET NULL`. Deleting a goal does not delete sessions.
- `FocusSession.roomId` → `Room.id`: Uses `ON DELETE SET NULL`. Closing/deleting a room does not delete sessions.
- `Group.createdBy` → `user.id`: Uses `ON DELETE SET NULL`. The original creator may leave; ownership transfers via `GroupMembership`.

---

# Section 23 — Transactions

| Operation | Atomicity Requirement | Tables Involved | Failure Behavior |
|---|---|---|---|
| **Accept Friend Request** | Single transaction | `Friendship` (update status), `Notification` (create acceptance notification) | Rollback both. Request remains PENDING. |
| **Block User** | Single transaction | `Block` (insert), `Friendship` (delete if exists) | Rollback both. Neither change persists. |
| **Complete Focus Session** | Single transaction | `FocusSession` (update status, set totalFocusedSeconds), `SessionEvent` (insert COMPLETED), `DailyContribution` (upsert), `Goal` (conditionally update to COMPLETED) | Rollback all. Session remains ACTIVE. Client retries. |
| **Create Group** | Single transaction | `Group` (insert), `GroupMembership` (insert OWNER) | Rollback both. |
| **Leave Group (Owner)** | Single transaction | `GroupMembership` (delete owner, update next member to OWNER). If last member: soft-delete `Group`. | Rollback all. |
| **Delete Account** | Background job (multi-step) | All user data across all tables | Idempotent. Job can be retried safely. Each step is individually idempotent. |
| **Start Focus Session** | Single transaction | `FocusSession` (insert), `SessionEvent` (insert STARTED) | Rollback both. Client retries. |

**Retries are safe** for all transactions listed above because:
- Insert operations use client-generated UUIDs — inserting the same UUID twice fails on the unique constraint, which is caught and treated as success (idempotent).
- Update operations are guarded by status checks — updating a session that is already COMPLETED is a no-op.

---

# Section 24 — Derived Data

| Field | Classification | Source of Truth | Consistency Mechanism |
|---|---|---|---|
| `FocusSession.totalFocusedSeconds` | DERIVED | `SessionEvent` records | Computed on session completion. Reconciled by cleanup job for any mismatches. |
| `DailyContribution.totalFocusedSeconds` | DERIVED | `FocusSession` records for that user+date | Write-through on session completion. Nightly reconciliation job. |
| `DailyContribution.goalCompleted` | DERIVED | `Goal.status` for that user+date | Write-through on goal completion. Nightly reconciliation. |
| `DailyContribution.sessionsCount` | DERIVED | `COUNT(FocusSession)` for that user+date | Write-through on session completion. Nightly reconciliation. |
| `Profile.currentStreak` | DERIVED | `DailyContribution` records (consecutive days) | Updated by nightly streak job. Opportunistically updated on session completion. |
| `Profile.longestStreak` | DERIVED | Historical max of `currentStreak` | Updated by nightly streak job. |
| Goal progress percentage | DERIVED (not stored) | `SUM(FocusSession.totalFocusedSeconds)` | Computed at query time. Never stored. |
| Contribution intensity level | DERIVED (not stored) | `DailyContribution.totalFocusedSeconds` | Computed at render time by the client. |
| Unread notification count | DERIVED (cached in Redis) | `COUNT(Notification WHERE read = false)` | Cached in Redis. Invalidated on notification create/read. |
| Analytics (best hours, etc.) | DERIVED (cached in Redis) | `FocusSession` records | Computed on request, cached 15 min in Redis. |

---

# Section 25 — Analytics Data

All analytics are derived from `FocusSession` and `DailyContribution`. No separate analytics tables are introduced.

| Metric | Derivation | Required Query |
|---|---|---|
| Total focus time (period) | `SUM(totalFocusedSeconds) FROM FocusSession WHERE userId = X AND startedAt BETWEEN A AND B` | Index: `(userId, startedAt)` |
| Average session length | `AVG(totalFocusedSeconds) FROM FocusSession WHERE userId = X AND status = 'COMPLETED' AND startedAt BETWEEN A AND B` | Same index |
| Longest session | `MAX(totalFocusedSeconds) FROM FocusSession WHERE ...` | Same index |
| Streak (current/longest) | Read from `Profile.currentStreak` / `Profile.longestStreak` | Direct field read |
| Goal completion rate | `COUNT(CASE WHEN status = 'COMPLETED') / COUNT(*) FROM Goal WHERE userId = X AND startDate BETWEEN A AND B` | Index: `(userId, period, startDate)` |
| Best productivity hours | `EXTRACT(HOUR FROM startedAt AT TIME ZONE profile.timezone), SUM(totalFocusedSeconds) GROUP BY hour` | Index: `(userId, startedAt)` + timezone conversion |
| Best weekdays | `EXTRACT(DOW FROM startedAt AT TIME ZONE profile.timezone), SUM(totalFocusedSeconds) GROUP BY dow` | Same |
| Activity distribution | `activityTypeId, SUM(totalFocusedSeconds) GROUP BY activityTypeId` | Index: `(userId, activityTypeId, startedAt)` |

**Redis caching:** Analytics query results are cached in Redis with a 15-minute TTL. The cache key includes the user ID and the query period: `cache:analytics:{userId}:{period}`. Cache is invalidated on session completion (write-through).

**WeeklyReport** is the sole stored analytics snapshot. It freezes the week's numbers at generation time so users can review past reports without recalculation.

---

# Section 26 — Time and Timezones

## Rules

1. **All timestamps in PostgreSQL are `TIMESTAMPTZ` stored in UTC.** No exceptions.
2. **The user's IANA timezone is stored on `Profile.timezone`.** The client sends this on registration and updates it when a change is detected.
3. **`DATE` fields** (`Goal.startDate`, `Goal.endDate`, `DailyContribution.date`, `MoodEntry.date`, `WaterEntry.date`) represent **calendar dates in the user's timezone.** They are not UTC dates. A goal with `startDate = 2026-08-19` means "August 19th in whatever timezone the user was in."
4. **The "day" for contribution calendar purposes** is determined by the user's timezone at the time the session started, stored in `FocusSession.clientTimezone`. A session started at 11:30 PM Eastern on Aug 19 belongs to Aug 19 (Eastern), even if it completes at 12:30 AM (Aug 20) Eastern.
5. **Midnight crossover:** If a session crosses midnight in the user's timezone, the entire session is assigned to the **start date**. Splitting proportionally (as mentioned in the PRD) introduces excessive complexity. Assignment to start date is simpler, and a session that started on Tuesday night is psychologically associated with Tuesday, not Wednesday.

> **Conflict Note — Midnight Crossover:** The PRD (§21) suggests splitting session time proportionally across days. This document assigns the entire session to the start date. **Resolution:** Full assignment to the start date is recommended because: (1) splitting requires recalculating two `DailyContribution` rows on every session completion, (2) proportional splitting creates confusing UX when a 2-hour session appears as 30 min on day A and 90 min on day B, (3) the user's mental model is "I worked last night" — they associate the session with when they started. If the product team insists on splitting, the schema supports it (query sessions by timestamp range per day), but the write-through logic becomes more complex.

6. **DST transitions:** If a user's timezone observes DST, a day can be 23 or 25 hours. This does not affect the database — all timestamps are UTC. The conversion to local calendar dates handles the DST shift correctly because IANA timezone identifiers encode DST rules.
7. **Timezone travel:** When the user physically moves to a new timezone, the client detects the change via `Intl.DateTimeFormat().resolvedOptions().timeZone` and sends an update to the server. New sessions use the new timezone. Old sessions retain their original `clientTimezone` — historical data is not retroactively adjusted.
8. **Weekly boundaries:** ISO 8601 — Monday is the first day of the week. A weekly goal starting on "this week" uses Monday 00:00:00 to Sunday 23:59:59 in the user's timezone.

---

# Section 27 — Scalability

## Growth Analysis

### 1,000 Users (~10K sessions/month)

All queries are fast. No indexes are under pressure. Single Neon compute unit handles the load. No caching needed (but it is in place). Single Railway instance handles all API traffic.

### 10,000 Users (~100K sessions/month)

- `FocusSession` table: ~1.2M rows after one year. All indexed queries remain fast (milliseconds). No action needed.
- `SessionEvent` table: ~5M rows (avg 4 events per session). Indexed by `(sessionId, timestamp)`. Still fast.
- `DailyContribution`: ~3.6M rows (10K users × 365 days). Indexed by `(userId, date)`. Very fast.
- Connection pooling becomes important — Neon's built-in PgBouncer handles this.

### 100,000 Users (~1M sessions/month)

- `FocusSession`: ~12M rows/year. Query performance remains good with indexes but analytics queries (best hours, weekly trends) start taking 100–500ms. Redis caching is essential here.
- `ChatMessage`: Minimal footprint due to 24-hour retention. Never accumulates.
- `Notification`: ~30M rows/year before cleanup. The 30-day retention prevents unbounded growth.
- **Read replicas** should be introduced for analytics queries. Prisma supports read replicas via `$extends` or separate client instances.
- **Connection pooling** needs monitoring. Neon Pro's pooler handles up to ~500 concurrent connections.

### 1,000,000 Users (~10M sessions/month)

- `FocusSession`: ~120M rows/year. The table benefits from **range partitioning** on `startedAt` (monthly partitions). This keeps each partition at ~10M rows, enabling efficient partition pruning for date-range queries.
- `SessionEvent`: ~500M rows/year. Partition by `createdAt` (monthly) with the same strategy.
- `DailyContribution`: ~365M rows. Partition by `userId` hash to distribute evenly.
- **Archival:** Sessions older than 2 years can be moved to a cold storage table or exported to object storage (S3/Cloudflare R2). The contribution calendar still shows the grid (data in `DailyContribution` is retained), but drilling into individual old sessions queries the archive.
- **Chat:** Remains trivially small due to 24-hour retention. Even at 1M users, chat never becomes a bottleneck.
- **Connection pool:** Consider PgBouncer in front of a dedicated PostgreSQL instance (migrate off Neon serverless to a self-managed or dedicated instance if connection limits become restrictive).

---

# Section 28 — Data Retention Summary

| Data | Retention | Cleanup Mechanism | Rationale |
|---|---|---|---|
| FocusSession | Indefinite | None (archival at 2+ years at 1M scale) | Core product value |
| SessionEvent | Same as FocusSession | Cascades from FocusSession | Required for accuracy |
| DailyContribution | Indefinite | None | Contribution calendar must show full history |
| ChatMessage | 24 hours | Nightly job: `DELETE FROM ChatMessage WHERE createdAt < NOW() - '24 hours'` | Product-mandated ephemeral chat |
| Notification | 30 days (read: 7 days) | Nightly job: soft-delete read notifs after 7 days, hard-delete all after 30 days | Prevents unbounded growth |
| AuditLog | 1 year | Nightly job: `DELETE FROM AuditLog WHERE createdAt < NOW() - '1 year'` | Security compliance |
| Devices (stale) | 90 days inactive | Cleanup job: delete devices with `lastActiveAt < NOW() - '90 days'` | Dead push tokens waste notification attempts |
| Declined friendships | 30 days | Cleanup job | Allows re-requesting after cooldown |
| Soft-deleted groups | 90 days | Cleanup job hard-deletes | Data hygiene |
| Deleted user data | 30 days post-deletion | Background job (see §20) | Privacy commitment |

---

# Section 29 — Entity Relationship Diagram

## High-Level Overview

```mermaid
erDiagram
    User ||--|| Profile : "extends"
    User ||--o{ FocusSession : "owns"
    User ||--o{ Goal : "owns"
    User ||--o{ MoodEntry : "owns"
    User ||--o{ WaterEntry : "owns"
    User ||--o{ Notification : "receives"
    User ||--o{ Device : "registers"
    User ||--o{ WeeklyReport : "receives"
    User ||--o{ AuditLog : "performs"
    User ||--o{ DailyContribution : "accumulates"

    User ||--o{ Friendship : "requester"
    User ||--o{ Friendship : "addressee"
    User ||--o{ Block : "blocker"
    User ||--o{ Block : "blocked"

    User ||--o{ GroupMembership : "joins"
    Group ||--o{ GroupMembership : "has"

    User ||--o{ ActivityType : "creates custom"
    ActivityType ||--o{ FocusSession : "categorizes"

    FocusSession ||--o{ SessionEvent : "has"
    FocusSession }o--o| Goal : "contributes to"
    FocusSession }o--o| Room : "in"

    Room ||--o{ RoomParticipation : "tracks"
    Room ||--o{ ChatMessage : "contains"
    Room }o--o| Group : "belongs to"

    User ||--o{ RoomParticipation : "participates"
    User ||--o{ ChatMessage : "sends"

    User ||--o{ NotificationPreference : "configures"
```

## Sessions Domain Detail

```mermaid
erDiagram
    FocusSession {
        UUID id PK
        TEXT userId FK
        UUID activityTypeId FK
        TEXT activityName
        ENUM timerMode
        INT targetDurationSeconds
        ENUM status
        UUID roomId FK
        UUID goalId FK
        TIMESTAMPTZ startedAt
        TIMESTAMPTZ completedAt
        INT totalFocusedSeconds
        TEXT clientTimezone
    }

    SessionEvent {
        UUID id PK
        UUID sessionId FK
        ENUM eventType
        TIMESTAMPTZ timestamp
        TIMESTAMPTZ clientTimestamp
    }

    Goal {
        UUID id PK
        TEXT userId FK
        UUID activityTypeId FK
        ENUM period
        INT targetDurationSeconds
        DATE startDate
        DATE endDate
        ENUM status
        TIMESTAMPTZ completedAt
    }

    DailyContribution {
        UUID id PK
        TEXT userId FK
        DATE date
        INT totalFocusedSeconds
        BOOLEAN goalCompleted
        INT sessionsCount
    }

    FocusSession ||--o{ SessionEvent : "has"
    FocusSession }o--o| Goal : "contributes to"
```

## Social Domain Detail

```mermaid
erDiagram
    Friendship {
        UUID id PK
        TEXT requesterId FK
        TEXT addresseeId FK
        ENUM status
        TIMESTAMPTZ createdAt
    }

    Block {
        UUID id PK
        TEXT blockerId FK
        TEXT blockedId FK
        TIMESTAMPTZ createdAt
    }

    Group {
        UUID id PK
        TEXT name
        TEXT description
        TEXT createdBy FK
        INT maxMembers
        TIMESTAMPTZ deletedAt
    }

    GroupMembership {
        UUID id PK
        UUID groupId FK
        TEXT userId FK
        ENUM role
        TIMESTAMPTZ joinedAt
    }

    Room {
        UUID id PK
        ENUM type
        UUID groupId FK
        TEXT createdBy FK
        TIMESTAMPTZ closedAt
    }

    RoomParticipation {
        UUID id PK
        UUID roomId FK
        TEXT userId FK
        TIMESTAMPTZ joinedAt
        TIMESTAMPTZ leftAt
    }

    ChatMessage {
        UUID id PK
        UUID roomId FK
        TEXT senderId FK
        TEXT content
        TIMESTAMPTZ createdAt
    }

    Group ||--o{ GroupMembership : "has"
    Group ||--o| Room : "has room"
    Room ||--o{ RoomParticipation : "tracks"
    Room ||--o{ ChatMessage : "contains"
```

---

# Section 30 — Prisma-Ready Specification

Every entity below maps directly to a Prisma `model`. The Prisma engineer translates field types as follows:
- `UUID` → `String @id @default(uuid())`
- `TEXT` → `String`
- `INTEGER` → `Int`
- `BOOLEAN` → `Boolean`
- `TIMESTAMPTZ` → `DateTime`
- `DATE` → `DateTime @db.Date`
- `TIME` → `DateTime @db.Time`
- `ENUM` → Prisma `enum`
- `JSONB` → `Json`

### Enums

```
enum FriendshipStatus { PENDING, ACCEPTED, DECLINED }
enum VisibilityLevel { EVERYONE, FRIENDS_ONLY, NOBODY }
enum TimerMode { POMODORO, STOPWATCH, COUNTDOWN }
enum SessionStatus { ACTIVE, PAUSED, COMPLETED, CANCELLED, ABANDONED }
enum SessionEventType { STARTED, PAUSED, RESUMED, BREAK_STARTED, BREAK_ENDED, COMPLETED, CANCELLED, ABANDONED }
enum GoalPeriod { DAILY, WEEKLY }
enum GoalStatus { ACTIVE, COMPLETED, CANCELLED }
enum RoomType { ONE_TO_ONE, GROUP }
enum GroupRole { OWNER, MEMBER }
enum NotificationType { FRIEND_REQUEST, FRIEND_ACCEPTED, SESSION_INVITE, GOAL_REMINDER, STREAK_WARNING, WEEKLY_REPORT, SYSTEM }
enum DevicePlatform { IOS, ANDROID, WEB }
enum MoodValue { DRAINED, LOW, STEADY, GOOD, ENERGIZED }
```

### Model Quick Reference

| Model | PK | Unique Constraints | Key FKs | Soft Delete | Key Indexes |
|---|---|---|---|---|---|
| `Profile` | `id` (UUID) | `userId` | `userId → user.id` | No | `userId` |
| `ActivityType` | `id` (UUID) | `(userId, name)` partial | `userId → user.id` | Archive flag | `(userId, isArchived)` |
| `FocusSession` | `id` (UUID) | — | `userId`, `activityTypeId`, `roomId?`, `goalId?`, `deviceId?` | No | `(userId, startedAt)`, `(userId, activityTypeId, startedAt)`, `(userId, status)` |
| `SessionEvent` | `id` (UUID) | `(sessionId, eventType, clientTimestamp)` | `sessionId` | No | `(sessionId, timestamp)` |
| `Goal` | `id` (UUID) | — | `userId`, `activityTypeId` | No | `(userId, period, startDate)`, `(userId, status, endDate)` |
| `DailyContribution` | `id` (UUID) | `(userId, date)` | `userId` | No | `(userId, date)` |
| `Friendship` | `id` (UUID) | `(requesterId, addresseeId)` | `requesterId`, `addresseeId` | No | `(requesterId, status)`, `(addresseeId, status)` |
| `Block` | `id` (UUID) | `(blockerId, blockedId)` | `blockerId`, `blockedId` | No | `blockedId` |
| `Group` | `id` (UUID) | — | `createdBy` | Yes (`deletedAt`) | — |
| `GroupMembership` | `id` (UUID) | `(groupId, userId)` | `groupId`, `userId` | No | `userId` |
| `Room` | `id` (UUID) | — | `groupId?`, `createdBy` | No (uses `closedAt`) | `(groupId, closedAt)` partial |
| `RoomParticipation` | `id` (UUID) | — | `roomId`, `userId` | No | `(roomId, leftAt)` partial, `(userId, joinedAt)` |
| `ChatMessage` | `id` (UUID) | — | `roomId`, `senderId` | No (24h hard delete) | `(roomId, createdAt)`, `createdAt` |
| `Notification` | `id` (UUID) | — | `userId` | Yes (`deletedAt`) | `(userId, read, createdAt)`, `(userId, type, createdAt)` |
| `NotificationPreference` | `id` (UUID) | `(userId, type)` | `userId` | No | — |
| `MoodEntry` | `id` (UUID) | — | `userId`, `sessionId?` | No | `(userId, date)` |
| `WaterEntry` | `id` (UUID) | — | `userId` | No | `(userId, date)` |
| `WeeklyReport` | `id` (UUID) | `(userId, weekStartDate)` | `userId` | No | `(userId, weekStartDate)` |
| `Device` | `id` (UUID) | `(userId, pushToken)` partial | `userId` | No | `userId` |
| `AuditLog` | `id` (UUID) | — | `userId` | No | `(userId, createdAt)`, `createdAt` |

---

# Section 31 — Query Patterns

| # | Purpose | Tables | Filters | Order | Pagination | Index Used | Frequency |
|---|---|---|---|---|---|---|---|
| Q1 | User's active goals today | `Goal` | `userId, status=ACTIVE, startDate <= today, endDate >= today` | `startDate ASC` | None (small set) | `(userId, status, endDate)` | Very high (every Home load) |
| Q2 | Goal progress | `FocusSession` | `userId, activityTypeId, startedAt BETWEEN goal.start AND goal.end, status=COMPLETED` | — (aggregate) | None | `(userId, activityTypeId, startedAt)` | Very high |
| Q3 | Today's sessions | `FocusSession` | `userId, startedAt BETWEEN today_start AND today_end` | `startedAt DESC` | None | `(userId, startedAt)` | High |
| Q4 | Session history | `FocusSession` | `userId, optionally activityTypeId` | `startedAt DESC` | Cursor on `(startedAt, id)` | `(userId, startedAt)` | Medium |
| Q5 | Contribution calendar (365 days) | `DailyContribution` | `userId, date BETWEEN today-365 AND today` | `date ASC` | None (365 rows max) | `(userId, date)` | High |
| Q6 | My friends | `Friendship` | `(requesterId = me OR addresseeId = me) AND status = ACCEPTED` | `updatedAt DESC` | None (small set) | `(requesterId, status)` + `(addresseeId, status)` | High |
| Q7 | Pending friend requests | `Friendship` | `addresseeId = me AND status = PENDING` | `createdAt DESC` | None | `(addresseeId, status)` | Medium |
| Q8 | Group members | `GroupMembership` | `groupId` | `joinedAt ASC` | None (max 12) | `(groupId, userId)` unique | Medium |
| Q9 | Chat messages (room) | `ChatMessage` | `roomId` | `createdAt DESC` | Cursor on `(createdAt, id)` | `(roomId, createdAt)` | High (when in room) |
| Q10 | Unread notifications | `Notification` | `userId, read = false, deletedAt IS NULL` | `createdAt DESC` | Cursor on `(createdAt, id)` | `(userId, read, createdAt)` | Very high |
| Q11 | Best productivity hours | `FocusSession` | `userId, status = COMPLETED, startedAt within period` | — (aggregate GROUP BY hour) | None | `(userId, startedAt)` | Low (analytics) |
| Q12 | Daily water total | `WaterEntry` | `userId, date = today` | — (aggregate SUM) | None | `(userId, date)` | Medium |
| Q13 | Mood history (30 days) | `MoodEntry` | `userId, date BETWEEN today-30 AND today` | `createdAt DESC` | None | `(userId, date)` | Low |
| Q14 | Weekly report | `WeeklyReport` | `userId, weekStartDate` | `weekStartDate DESC` | Cursor | `(userId, weekStartDate)` | Low |
| Q15 | Active session check | `FocusSession` | `userId, status IN (ACTIVE, PAUSED)` | — | None (0 or 1 result) | `(userId, status)` | High |

---

# Section 32 — Database Anti-Patterns to Avoid

1. **NEVER increment a counter every second in PostgreSQL.** The timer runs client-side. The database records events (start, pause, resume, complete), not ticks.

2. **NEVER query all FocusSession records to render the contribution calendar.** Use the pre-aggregated `DailyContribution` table. Scanning millions of sessions for a grid of 365 squares is O(n) when it should be O(365).

3. **NEVER store JSON blobs for relational data.** The only JSONB field is `Notification.data`, which stores unstructured navigation metadata. Relationships, statuses, and anything that is queried or filtered must be proper columns with types and constraints.

4. **NEVER use local timestamps as database truth.** All timestamps are UTC `TIMESTAMPTZ`. The `clientTimestamp` field exists for conflict resolution, never as the authoritative value.

5. **NEVER store presence or WebRTC state in PostgreSQL.** Online status, camera state, and signaling data changes every second. These belong in Redis.

6. **NEVER perform unbounded queries.** Every list query must have either a `LIMIT`, a cursor-based pagination, or a known maximum cardinality (groups have ≤12 members). No `SELECT *` without bounds.

7. **NEVER skip foreign key indexes.** Prisma does not auto-create indexes on foreign key columns. Every `@relation` field must have an explicit `@@index`. Missing FK indexes cause full table scans on `JOIN` and `ON DELETE CASCADE`.

8. **NEVER rely exclusively on application-level validation.** `CHECK` constraints, `UNIQUE` constraints, and `NOT NULL` protect the data even when application bugs bypass validation. The database is the last line of defense.

9. **NEVER store derived analytics as source of truth.** `Profile.currentStreak`, `DailyContribution.totalFocusedSeconds`, and `FocusSession.totalFocusedSeconds` are all DERIVED. They can be recomputed from source records. If they ever disagree with the source, the source wins.

10. **NEVER create N+1 query patterns.** When loading a list of sessions with their events, use Prisma's `include` to eager-load in a single query. When loading friends with their profiles, use `include`. Never loop and query.

11. **NEVER store push notification delivery state in PostgreSQL.** Whether a push was delivered, opened, or failed is tracked by the Expo Push API and logged via Pino. It is not a persistent database concern.

12. **NEVER let a single user's data bloat affect all users.** Partition strategies at scale ensure that a power user with 10,000 sessions does not degrade queries for a new user with 5 sessions.

---

# Section 33 — Final Architecture Review

| Question | Answer |
|---|---|
| Can this schema support every approved feature? | **Yes.** Every feature in the PRD, Architecture Doc, and UX Blueprint has a corresponding data model. |
| Are there unnecessary tables? | **No.** Every table was evaluated against the rejected entities list (§2). Only tables with clear ownership and purpose survive. |
| Are any entities missing? | **No.** The WeeklyReport entity was almost omitted but is required by the UX Blueprint (S-27). |
| Are relationships unambiguous? | **Yes.** Every FK is explicit. Every cardinality is documented. |
| Are privacy boundaries enforceable? | **Yes.** Privacy fields on Profile control visibility. Mood and water data have no cross-user access path. Blocked users are filtered at the friendship query layer. |
| Can offline synchronization work? | **Yes.** Client-generated UUIDs, append-only immutable records, per-domain conflict strategies, and `updatedAt` cursors support the approved LWW strategy. |
| Can contribution calendars scale? | **Yes.** `DailyContribution` is pre-aggregated. 365 rows per user per year. The query is bounded and indexed. |
| Can chat scale? | **Yes.** 24-hour retention prevents accumulation. Even at 1M users, the chat table never exceeds a few million rows. |
| Can session history scale? | **Yes.** Indexed on `(userId, startedAt)`. At extreme scale (1M users), range partitioning by `startedAt` keeps partitions manageable. |
| Are timestamps and timezones correct? | **Yes.** UTC everywhere. User timezone on Profile. DATE fields for calendar dates in user timezone. Session's `clientTimezone` for contribution date assignment. |
| Are derived values clearly separated? | **Yes.** Every derived field is labeled DERIVED with a documented consistency mechanism. |
| Can account deletion be handled safely? | **Yes.** Cascading hard deletion across all tables. 30-day grace period. Background job handles the multi-table cleanup. AuditLog entries anonymized. |
| Can the schema evolve without destructive migrations? | **Yes.** All new features can be added as new tables or nullable columns. No existing table requires restructuring for approved future features (OAuth, desktop, integrations). |
| Are important queries indexed? | **Yes.** 31 queries cataloged in §31, each with its supporting index identified in §21. |
| Is the model simple enough for a small team? | **Yes.** 20 application tables (excluding Better Auth's 4). No exotic patterns. Standard relational design. Any senior backend engineer can understand and implement this within a week. |

---

*End of Database Design Specification.*
