# Grove — Implemented Features

**Phase:** First Vertical Slice (`feat/first-vertical-slice`)

## Implemented End-to-End (Frontend ↔ NestJS API ↔ PostgreSQL)

### 1. Monorepo & Database Foundation
- Turborepo + npm workspaces (`apps/api`, `apps/web`, `packages/database`, `packages/shared`, `packages/config-typescript`).
- Canonical Prisma `7.10.1` schema in `packages/database/prisma/schema.prisma` (25 models, 12 enums, `@prisma/adapter-pg` driver adapter, `prisma.config.ts`).
- Initial Prisma migration (`prisma/migrations/`) including all PostgreSQL `CHECK` constraints, partial unique indexes, composite foreign keys (`FocusSession` → `Device`, `SessionDailySplit` → `FocusSession`), and `TIMESTAMPTZ(6)` precision.
- Built-in `ActivityType` seeding (`Study`, `Coding`, `Reading`, `Work` with `userId = NULL`).

### 2. Backend (`apps/api` — NestJS 11 Modular Monolith)
- Zod-validated environment configuration (`ConfigModule` fail-fast startup check).
- `DatabaseModule` with `PrismaService` (`PrismaPg` + `pg.Pool`).
- `AuthModule` powered by Better Auth `1.7.29` (`@better-auth/prisma-adapter@1.7.29`, email/password auth, httpOnly cookies + Bearer plugin, automatic 1:1 `Profile` creation hook).
- Global `BetterAuthGuard` (`@AllowAnonymous()` opt-out; extracts `user.id` strictly from verified session).
- Global `ZodValidationPipe`, `GlobalExceptionFilter`, `CorrelationIdMiddleware`, Helmet, CORS, Pino structured logging, and URI API versioning (`/api/v1/...`).
- `GET /api/v1/health` database connectivity check.
- `GET /api/v1/me` & `PATCH /api/v1/me` authenticated user profile routes.
- `GET /api/v1/activities` activity list (global built-ins + user's non-archived custom types).
- `POST /api/v1/sessions`, `GET /api/v1/sessions/active`, `GET /api/v1/sessions`, `GET /api/v1/sessions/:id`, `POST /api/v1/sessions/:id/events`:
  - Client-generated UUID v4 IDs, monotonic `sequenceNumber`, `clientTimestamp`, and persistent `deviceId` ownership binding.
  - Idempotent event retries, state-machine validation, clock-skew / >24h quarantine guards, and supersession boundary clamping.
  - Proportional midnight-crossing splits via `SessionDailySplit` and `DailyContribution` recomputation inside a `SELECT ... FROM "Profile" FOR UPDATE` ACID transaction.
- `GET /api/v1/contributions/today` & `GET /api/v1/contributions/calendar`.

### 3. Frontend (`apps/web` — Next.js 15 + React 19 + Tailwind CSS v4)
- Grove warm dark design language (`#121110` primary, `#1C1A18` surface, `#D4A574` warm amber, `#E8E0D6` warm cream text, `DM Sans` + `JetBrains Mono`).
- `/signup` and `/login` wired to Better Auth.
- `/` Dashboard showing real daily focused seconds, session count, active-session resume banner, activity/mode selector (`Study`, `Coding`, `Reading`, `Work`; `Stopwatch`, `Pomodoro`, `Countdown`), and recent sessions.
- `/session` Active Session & Session Complete views with refresh-resilient timer reconstruction from persisted `FocusSession` + `SessionEvent` records (no server tick counter, no fake localStorage session state).
- `/history` Session History with activity filters and day-grouped logs.

## Planned (Not Yet Implemented)
- Mobile client (`apps/mobile` React Native Expo).
- Offline mutation queue / local SQLite sync (network required for session state changes in Slice 1).
- Daily & weekly Goals CRUD and automatic goal completion.
- Friends, Friend Requests, Blocking, Groups, and Silent Video/Text Study Rooms (`Socket.IO`, `WebRTC`, `Redis`).
- Contribution Calendar 365-day visualization, Analytics Dashboard, Weekly Reports, Water Tracker, Mood Tracker, Push Notifications, and Focus Detection.
