# Software Architecture Document

## Accountability Tracker Platform

**Version:** 1.0
**Date:** July 2026
**Author:** Principal Software Architect
**Status:** Pre-Development

---

# Table of Contents

1. [High Level Architecture](#1-high-level-architecture)
2. [Engineering Philosophy](#2-engineering-philosophy)
3. [Monorepo Structure](#3-monorepo-structure)
4. [Module Architecture](#4-module-architecture)
5. [Frontend Architecture](#5-frontend-architecture)
6. [Backend Architecture](#6-backend-architecture)
7. [Mobile Architecture](#7-mobile-architecture)
8. [Shared Packages](#8-shared-packages)
9. [Authentication Architecture](#9-authentication-architecture)
10. [Authorization Strategy](#10-authorization-strategy)
11. [Database Strategy](#11-database-strategy)
12. [Redis Strategy](#12-redis-strategy)
13. [WebRTC Architecture](#13-webrtc-architecture)
14. [Socket.IO Architecture](#14-socketio-architecture)
15. [Offline Synchronization](#15-offline-synchronization)
16. [Notification System](#16-notification-system)
17. [Background Jobs](#17-background-jobs)
18. [Logging Strategy](#18-logging-strategy)
19. [Monitoring Strategy](#19-monitoring-strategy)
20. [Security Strategy](#20-security-strategy)
21. [Performance Strategy](#21-performance-strategy)
22. [Scalability Strategy](#22-scalability-strategy)
23. [Deployment Strategy](#23-deployment-strategy)
24. [Disaster Recovery](#24-disaster-recovery)
25. [Risks](#25-risks)
26. [Engineering Trade-offs](#26-engineering-trade-offs)
27. [Future Expansion](#27-future-expansion)

---

# 1. High Level Architecture

## System Overview

The platform is a **three-tier application** composed of a web client, a mobile client, and a single backend service. All three applications share type definitions, validation schemas, and constants through shared packages inside a Turborepo monorepo.

```
┌─────────────────┐    ┌──────────────────┐
│   Next.js 15    │    │  React Native    │
│   (Web Client)  │    │  Expo (Mobile)   │
└────────┬────────┘    └────────┬─────────┘
         │                      │
         │    HTTPS / WSS       │
         └──────────┬───────────┘
                    │
         ┌──────────▼───────────┐
         │      NestJS API      │
         │  (Modular Monolith)  │
         └──┬───────┬───────┬───┘
            │       │       │
     ┌──────▼──┐ ┌──▼───┐ ┌─▼──────────┐
     │ Neon    │ │Upstash│ │ External   │
     │ Postgres│ │ Redis │ │ Services   │
     └─────────┘ └───────┘ │ (FCM,      │
                            │  Cloudinary,│
                            │  Resend,    │
                            │  TURN)      │
                            └─────────────┘
```

## Why a Monolith, Not Microservices

At this stage, a **modular monolith** is the correct choice. Microservices introduce network boundaries, distributed transactions, service discovery, and operational complexity that would slow down a small team building an MVP. The NestJS module system provides clean domain boundaries within a single deployable unit. If a specific module (e.g., Notifications or Analytics) becomes a bottleneck beyond 500K users, it can be extracted into its own service at that point. Premature decomposition is the most expensive architectural mistake a startup can make.

## Why Not GraphQL

REST with well-defined DTOs is sufficient. The application has a finite, well-known set of screens. There is no complex relational data fetching that would justify GraphQL's query language overhead. GraphQL adds schema management, resolver complexity, N+1 query risks, and caching difficulty (no native HTTP caching). REST with TanStack Query provides excellent caching, deduplication, and stale-while-revalidate behavior out of the box.

## Why Not Event Sourcing or CQRS

The domain is not complex enough. A user's session history, goals, and contribution data are simple CRUD operations with straightforward read/write patterns. Event sourcing introduces significant operational overhead (event store, projections, eventual consistency reasoning) for minimal benefit in this domain. Standard transactional writes to PostgreSQL with read caching in Redis is the right pattern.

---

# 2. Engineering Philosophy

**Simplicity over cleverness.** Every engineer on the team should be able to understand any module within 15 minutes of reading it. If an abstraction requires a README to explain itself, it is too complex.

**Type safety is non-negotiable.** TypeScript is used across every application and package. Zod schemas defined once in the shared package enforce validation at the API boundary, the frontend form layer, and the mobile input layer simultaneously. A type error in the shared package should break the build for all consumers immediately.

**Feature-first, not layer-first.** Code is organized by domain (auth, friends, sessions, goals) rather than by technical layer (controllers, services, repositories). An engineer working on the Goals feature should find everything they need in a single directory, not scattered across six folders.

**Dependencies flow inward.** Controllers depend on Services. Services depend on Repositories. Repositories depend on Prisma. Nothing flows outward. No service should ever import from a controller. No repository should ever import from a service.

**Optimize for deletion.** Modules should be loosely coupled enough that removing an entire feature (e.g., Mood Tracking) requires deleting a single directory, removing it from the module imports, and running a database migration. Nothing else should break.

**No premature abstraction.** Do not create an interface for a service that will only ever have one implementation. Do not wrap Prisma in a generic repository base class. Introduce abstractions only when a second consumer demands it.

---

# 3. Monorepo Structure

```
accountability-tracker/
│
├── apps/
│   ├── web/                    # Next.js 15 (App Router)
│   ├── mobile/                 # React Native Expo
│   └── api/                    # NestJS Backend
│
├── packages/
│   ├── shared/                 # Types, Zod schemas, constants, utils
│   ├── database/               # Prisma schema, migrations, generated client
│   ├── config-typescript/      # Shared tsconfig bases
│   ├── config-eslint/          # Shared ESLint configurations
│   └── config-tailwind/        # Shared Tailwind CSS preset (web only)
│
├── tooling/
│   └── docker/                 # Dockerfiles for api, development compose
│
├── docs/                       # Architecture docs, ADRs, runbooks
│
├── .github/
│   └── workflows/              # GitHub Actions CI/CD pipelines
│
├── turbo.json                  # Turborepo pipeline configuration
├── pnpm-workspace.yaml         # pnpm workspace definition
├── package.json                # Root scripts, devDependencies
├── docker-compose.yml          # Local development services (Postgres, Redis)
├── .env.example                # Environment variable template
└── .gitignore
```

### Why Each Folder Exists

| Folder | Purpose | Justification |
|---|---|---|
| `apps/web` | Next.js 15 web application | Primary web client. Deployed to Vercel. |
| `apps/mobile` | React Native Expo application | Primary mobile client for Android and iOS. |
| `apps/api` | NestJS backend service | Single API serving both web and mobile. Deployed to Railway. |
| `packages/shared` | Shared TypeScript types, Zod schemas, enums, constants | Eliminates type drift between frontend and backend. A single source of truth for validation logic. |
| `packages/database` | Prisma schema, client, and migrations | Isolates the database layer. Both `apps/api` and any future scripts or seed tools import from here. Prevents Prisma generation from cluttering the API app. |
| `packages/config-typescript` | Base `tsconfig.json` files | Enforces consistent compiler options. Apps extend these bases with their own settings. Prevents configuration drift. |
| `packages/config-eslint` | Shared ESLint flat configs | Enforces consistent linting. One place to update rules, all apps inherit. |
| `packages/config-tailwind` | Tailwind CSS preset | Ensures design tokens (colors, spacing, typography) are consistent across web. Mobile does not consume this — it uses React Native StyleSheet. |
| `tooling/docker` | Dockerfiles | Separates build concerns from application logic. The API Dockerfile lives here, not inside `apps/api`, to keep app directories clean. |
| `docs/` | Documentation | Architecture Decision Records, runbooks, and this document. Lives in the repo so it's versioned alongside the code. |
| `.github/workflows` | CI/CD pipelines | Automated testing, linting, building, and deployment via GitHub Actions. |

### Why Turborepo

Turborepo was chosen over Nx for three reasons: (1) it is simpler — zero configuration to start, no plugins to install; (2) it integrates natively with Vercel's deployment pipeline and remote caching; (3) the team does not need Nx's advanced features (generators, affected graph analysis at scale). Turborepo solves the exact problem we have — parallel builds, intelligent caching, and dependency-aware task orchestration — with minimal overhead.

### Why pnpm

pnpm is the workspace package manager because it enforces strict dependency isolation through symlinked `node_modules`, preventing phantom dependency access. npm and yarn classic allow applications to accidentally import packages they do not explicitly declare. pnpm prevents this class of bugs entirely. It is also significantly faster and more disk-efficient than npm or yarn.

---

# 4. Module Architecture

The NestJS backend is organized as a **modular monolith**. Each domain has its own NestJS module containing everything it needs.

```
apps/api/src/
│
├── modules/
│   ├── auth/                   # Registration, login, sessions, tokens
│   ├── users/                  # Profile management, preferences, settings
│   ├── friends/                # Friend requests, friend list, blocking
│   ├── groups/                 # Study groups, membership, group settings
│   ├── sessions/               # Focus sessions: timers, pomodoro, stopwatch, countdown
│   ├── rooms/                  # Silent study rooms, real-time room state
│   ├── goals/                  # Daily goals, weekly goals, completion tracking
│   ├── contributions/          # Contribution calendar, streak calculation
│   ├── wellness/               # Water intake, mood tracking
│   ├── analytics/              # Weekly reports, personal insights
│   ├── notifications/          # Push notifications, in-app notifications
│   └── chat/                   # Room-scoped text chat
│
├── common/
│   ├── guards/                 # AuthGuard (global), RoomMemberGuard, etc.
│   ├── interceptors/           # LoggingInterceptor, TransformInterceptor
│   ├── filters/                # GlobalExceptionFilter
│   ├── pipes/                  # ZodValidationPipe
│   ├── decorators/             # @CurrentUser, @AllowAnonymous, @Roles
│   └── middleware/             # RateLimitMiddleware, CorrelationIdMiddleware
│
├── config/                     # NestJS ConfigModule setup, env validation
├── app.module.ts               # Root module importing all feature modules
└── main.ts                     # Bootstrap, global pipes/filters/interceptors
```

### Internal Module Structure

Every feature module follows a consistent internal layout:

```
modules/sessions/
├── sessions.module.ts          # Module declaration, imports, providers, exports
├── sessions.controller.ts      # HTTP endpoints (REST)
├── sessions.service.ts         # Business logic
├── sessions.repository.ts      # Data access (Prisma queries)
├── sessions.gateway.ts         # Socket.IO gateway (only if module has real-time)
├── dto/
│   ├── create-session.dto.ts   # Input validation (extends Zod schema from shared)
│   ├── update-session.dto.ts
│   └── session-response.dto.ts # Output shape
└── guards/
    └── session-owner.guard.ts  # Module-specific authorization
```

### Dependency Flow

```
Controller → Service → Repository → Prisma Client
     ↓            ↓
  DTOs/Pipes   Other Services (via DI, never circular)
```

**Controllers** handle HTTP concerns: route definitions, parameter extraction, response status codes. They contain zero business logic. They call the Service and return the result.

**Services** contain all business logic: validation beyond input shape, authorization checks, cross-module orchestration. A Service may inject other Services (e.g., `SessionsService` injects `GoalsService` to update goal progress when a session completes).

**Repositories** are thin wrappers around Prisma queries. They exist to keep raw database queries out of Services and to provide a seam for testing. They return domain-relevant shapes, not raw Prisma types.

**Gateways** handle Socket.IO events for modules that require real-time communication (Rooms, Presence, Chat, Notifications). They follow the same pattern as Controllers: extract data, call Service, emit results.

### Circular Dependency Prevention

NestJS circular dependencies are avoided by following a strict rule: **inter-module communication flows downward or sideways, never upward.** If Module A depends on Module B and Module B needs to notify Module A of a change, it uses NestJS's built-in `EventEmitter2` (event bus) to emit a domain event. Module A listens for that event. This breaks the circular import chain while keeping modules decoupled.

Example: When a Session completes, `SessionsService` emits a `session.completed` event. `GoalsService` and `ContributionsService` listen for this event independently, update their own state, and never import `SessionsModule`.

---

# 5. Frontend Architecture

## Next.js 15 (Web)

### App Router Structure

```
apps/web/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/             # Route group: login, register (no sidebar)
│   │   ├── (dashboard)/        # Route group: authenticated screens (with sidebar)
│   │   │   ├── page.tsx        # Home / Today view
│   │   │   ├── session/        # Active focus session screen
│   │   │   ├── goals/          # Goal management
│   │   │   ├── progress/       # Contribution calendar
│   │   │   ├── analytics/      # Analytics dashboard
│   │   │   ├── rooms/          # Silent study rooms
│   │   │   ├── friends/        # Friends management
│   │   │   ├── groups/         # Groups management
│   │   │   └── settings/       # User settings, preferences
│   │   ├── layout.tsx          # Root layout
│   │   └── global-error.tsx    # Error boundary
│   │
│   ├── components/             # Reusable UI components
│   │   ├── ui/                 # Primitives: Button, Input, Card, Modal
│   │   ├── features/           # Feature-specific: ContributionGrid, Timer, MoodPicker
│   │   └── layout/             # Sidebar, Header, BottomNav (mobile web)
│   │
│   ├── hooks/                  # Custom React hooks
│   │   ├── queries/            # TanStack Query hooks (useGoals, useSessions, etc.)
│   │   ├── mutations/          # TanStack Mutation hooks
│   │   └── use-socket.ts       # Socket.IO connection hook
│   │
│   ├── stores/                 # Zustand stores
│   │   ├── timer-store.ts      # Active timer state (runs client-side)
│   │   ├── presence-store.ts   # Online friends state (from Socket.IO)
│   │   └── room-store.ts       # Active room state
│   │
│   ├── lib/                    # Utilities
│   │   ├── api-client.ts       # Fetch wrapper with auth headers, base URL
│   │   ├── socket.ts           # Socket.IO client singleton
│   │   └── webrtc.ts           # WebRTC peer connection manager
│   │
│   └── styles/                 # Global CSS, Tailwind config
│
├── public/                     # Static assets
├── next.config.mjs
├── tailwind.config.ts          # Extends @repo/config-tailwind
└── tsconfig.json               # Extends @repo/config-typescript/nextjs
```

### State Management Strategy

State is divided into three categories with clear ownership:

| State Type | Owner | Tool | Reason |
|---|---|---|---|
| Server state | Backend | TanStack Query | Caching, deduplication, background refetch, stale-while-revalidate. Never manually manage server data in Zustand. |
| Client-only state | Browser | Zustand | Timer tick state, current room participants, UI flags. Ephemeral, does not persist. |
| Form state | Component | React Hook Form + Zod | Form values, validation errors, dirty tracking. Scoped to the form lifecycle. |

**Why TanStack Query and not SWR:** TanStack Query provides built-in mutation support with optimistic updates, query invalidation, infinite queries for pagination, offline persistence plugins, and devtools. SWR is lighter but lacks mutation primitives, which would require custom boilerplate.

**Why Zustand and not Redux or Jotai:** Zustand is minimal (no boilerplate, no providers, no reducers, no actions). The application has very little client-only state — a timer, a presence map, and a few UI flags. Redux's ceremony is unjustified. Jotai's atomic model is better suited for highly interconnected state graphs, which this application does not have.

### Data Fetching Pattern

All server communication flows through TanStack Query hooks in `hooks/queries/` and `hooks/mutations/`. Components never call `fetch` directly. This guarantees that:
- Identical requests from multiple components are deduplicated.
- Data is cached and served instantly on re-navigation.
- Background refetches keep data fresh without loading spinners.
- Offline mutations are queued and retried automatically.

---

# 6. Backend Architecture

## NestJS Application Bootstrap

The NestJS application starts in `main.ts` with the following global configuration:

**Global Pipes:** A custom `ZodValidationPipe` that validates incoming DTOs against Zod schemas from the shared package. This replaces `class-validator` entirely. Zod schemas are the single source of truth for validation across all platforms.

**Global Filters:** A `GlobalExceptionFilter` that catches all unhandled exceptions, logs them via Pino, formats them into a consistent error response shape, and reports them to Sentry.

**Global Interceptors:**
- `TransformInterceptor` — wraps all successful responses in a consistent envelope: `{ data: T, meta?: { pagination } }`.
- `LoggingInterceptor` — logs request method, URL, status code, and response time for every HTTP request.

**Body Parser:** Disabled globally. Better Auth requires raw body access. The NestJS Better Auth adapter re-attaches body parsing for non-auth routes.

**CORS:** Configured to whitelist the web application origin and the Expo development server. Production will whitelist the exact production domain.

**Helmet:** Applied globally for standard HTTP security headers (X-Content-Type-Options, X-Frame-Options, Strict-Transport-Security, etc.).

## Configuration Management

NestJS `ConfigModule` is initialized at the root level with a Zod schema validating all environment variables at startup. If any required variable is missing or malformed, the application fails fast with a clear error message before accepting traffic. This prevents runtime configuration bugs.

Environment variables include:
- `DATABASE_URL` — Neon pooled connection string.
- `DIRECT_DATABASE_URL` — Neon direct connection string (migrations only).
- `REDIS_URL` — Upstash Redis connection string.
- `BETTER_AUTH_SECRET` — Auth signing secret.
- `BETTER_AUTH_URL` — Auth base URL.
- `FCM_PROJECT_ID` — Firebase project for push notifications.
- `CLOUDINARY_URL` — Image upload configuration.
- `RESEND_API_KEY` — Email delivery.
- `SENTRY_DSN` — Error tracking.
- `POSTHOG_API_KEY` — Analytics.
- `TURN_SERVER_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` — WebRTC relay.

## Error Handling Strategy

All errors flow through the `GlobalExceptionFilter`. Errors are categorized:

| Error Type | HTTP Status | Client Message | Logged |
|---|---|---|---|
| Validation errors (Zod) | 400 | Field-level error details | No (expected) |
| Authentication errors | 401 | "Authentication required" | No (expected) |
| Authorization errors | 403 | "Insufficient permissions" | Yes (potential abuse) |
| Not found | 404 | "Resource not found" | No (expected) |
| Business logic errors | 409/422 | Domain-specific message | Yes |
| Rate limit exceeded | 429 | "Too many requests" | Yes (potential abuse) |
| Internal errors | 500 | "Something went wrong" | Yes + Sentry alert |

Internal implementation details (stack traces, database errors, Prisma messages) are never exposed to the client. The client receives a correlation ID that maps to the server-side log entry.

---

# 7. Mobile Architecture

## React Native Expo Structure

```
apps/mobile/
├── src/
│   ├── app/                    # Expo Router (file-based routing)
│   │   ├── (auth)/             # Login, Register screens
│   │   ├── (tabs)/             # Tab navigator (Home, Session, Progress, Friends, Settings)
│   │   ├── room/[id].tsx       # Dynamic route: study room
│   │   └── _layout.tsx         # Root layout with auth check
│   │
│   ├── components/             # React Native components
│   │   ├── ui/                 # Primitives: Button, Input, Card (React Native)
│   │   └── features/           # ContributionGrid, Timer, MoodPicker (React Native)
│   │
│   ├── hooks/                  # Same pattern as web (queries/, mutations/, use-socket.ts)
│   ├── stores/                 # Same Zustand stores as web (timer, presence, room)
│   ├── lib/                    # API client, socket, WebRTC (platform-specific)
│   └── services/               # Native services
│       ├── notifications.ts    # expo-notifications setup
│       ├── background.ts       # Background timer (expo-task-manager)
│       ├── secure-storage.ts   # expo-secure-store for tokens
│       └── network.ts          # @react-native-community/netinfo
│
├── app.json                    # Expo configuration
├── eas.json                    # EAS Build profiles
└── tsconfig.json
```

### Why Expo (Managed Workflow with Dev Builds)

Expo's managed workflow eliminates native build configuration for the majority of features. For the two features requiring native modules — WebRTC and Firebase Messaging — Expo Dev Builds (via EAS Build) allow installing native dependencies without ejecting. This preserves Expo's tooling benefits (OTA updates, EAS Submit, Expo Router) while supporting native requirements.

### Mobile-Specific Concerns

**Background Timer:** When the user starts a focus session and backgrounds the app, the timer must continue. On iOS, this requires `expo-task-manager` with background fetch. On Android, a foreground service notification keeps the timer alive. The timer state is persisted to local storage every 30 seconds so it can recover from a force-kill.

**Secure Token Storage:** Auth tokens are stored in `expo-secure-store` (iOS Keychain / Android Keystore), never in AsyncStorage. This prevents token theft from rooted/jailbroken devices.

**Push Notification Registration:** On first launch, the app requests notification permission and registers with the Expo Push Service. The resulting `ExpoPushToken` is sent to the backend and stored against the user's device record. The backend sends push notifications via the Expo Push API, which routes to FCM (Android) and APNs (iOS) transparently.

### Code Sharing Between Web and Mobile

The shared package (`packages/shared`) is consumed by both `apps/web` and `apps/mobile`. This includes:
- TypeScript type definitions for all API request/response shapes.
- Zod validation schemas for forms (used by React Hook Form on both platforms).
- Enums and constants (activity types, mood options, goal periods).
- Pure utility functions (streak calculation, time formatting, contribution grid logic).

UI components are **not shared** between web and mobile. React DOM and React Native have fundamentally different rendering targets. Attempting to share UI components (via react-native-web or similar) introduces abstraction cost that exceeds the duplication cost for an application of this size.

---

# 8. Shared Packages

## `packages/shared`

The most critical package. Contains everything that must remain consistent between frontend(s) and backend.

```
packages/shared/
├── src/
│   ├── types/                  # TypeScript interfaces and types
│   │   ├── user.ts
│   │   ├── session.ts
│   │   ├── goal.ts
│   │   ├── friend.ts
│   │   ├── room.ts
│   │   ├── contribution.ts
│   │   ├── wellness.ts
│   │   └── notification.ts
│   │
│   ├── schemas/                # Zod validation schemas
│   │   ├── auth.schema.ts
│   │   ├── session.schema.ts
│   │   ├── goal.schema.ts
│   │   └── ...
│   │
│   ├── constants/              # Enums, fixed values
│   │   ├── activity-types.ts   # WORK, STUDY, CODE, READ, CUSTOM
│   │   ├── mood-options.ts     # Mood enum
│   │   ├── timer-modes.ts      # POMODORO, STOPWATCH, COUNTDOWN
│   │   └── socket-events.ts   # All Socket.IO event name constants
│   │
│   └── utils/                  # Pure functions (no platform dependencies)
│       ├── streak.ts           # Streak calculation logic
│       ├── contribution.ts     # Grid data transformation
│       └── time.ts             # Duration formatting
│
├── package.json
└── tsconfig.json
```

**Why Zod schemas live here and not in the backend:** Because the same schema that validates a "Create Goal" form on the mobile client also validates the incoming request body on the backend. One schema, two enforcement points, zero drift. If a field is added to the schema, both the client form and the server validation update simultaneously because they import the same file.

## `packages/database`

```
packages/database/
├── prisma/
│   ├── schema.prisma           # The single schema file
│   └── migrations/             # Migration history
├── src/
│   └── index.ts                # Exports PrismaClient singleton
├── package.json
└── tsconfig.json
```

This package is consumed only by `apps/api`. Frontend applications never import from it. The Prisma Client is generated during `pnpm install` via a `postinstall` script in this package.

---

# 9. Authentication Architecture

## Why Better Auth

Better Auth was chosen over NextAuth/Auth.js, Clerk, and Supabase Auth for the following reasons:

- **Framework-agnostic:** It works with NestJS (our backend) without being tied to Next.js API routes. NextAuth is tightly coupled to Next.js.
- **Self-hosted:** No vendor dependency for authentication. Clerk is a hosted service, introducing a single point of failure and per-MAU cost.
- **Full control:** Password hashing, session management, and token lifecycle are fully controllable. This matters for the product's privacy principles.
- **TypeScript-native:** End-to-end type safety with the auth client.

## Authentication Flow

### Registration
1. Client submits email + password to Better Auth's registration endpoint.
2. Better Auth hashes the password (bcrypt), creates the user record in PostgreSQL, and returns a session.
3. The backend's `AuthModule` listener intercepts the `user.created` event and initializes default user preferences (timezone, notification settings, default activity types).
4. A welcome email is dispatched via Resend through the background job queue.

### Login
1. Client submits email + password.
2. Better Auth verifies credentials and creates a session.
3. Session token is returned as an `httpOnly`, `Secure`, `SameSite=Lax` cookie (web) or as a bearer token stored in `expo-secure-store` (mobile).

### Session Management
- Sessions are stored in PostgreSQL (via Better Auth's database adapter with Prisma).
- Session tokens have a configurable expiry (default: 7 days, sliding window).
- On each authenticated request, the `AuthGuard` verifies the session token against the database. If expired, the client is prompted to re-authenticate.

### Mobile Token Strategy
- Mobile clients cannot rely on cookies. Better Auth returns a bearer token.
- The token is stored in `expo-secure-store`.
- Every API request from the mobile client includes an `Authorization: Bearer <token>` header.
- TanStack Query's `queryClient` is configured with a default `queryFn` that injects this header automatically.

### Social Login (Future)
Better Auth supports OAuth providers (Google, Apple, GitHub). These are deferred to V1.5 but the architecture does not preclude them. No additional infrastructure is required — Better Auth handles the OAuth flow and maps external identities to internal user records.

---

# 10. Authorization Strategy

Authorization is enforced at three layers:

### Layer 1: Global Authentication Guard

The `AuthGuard` is registered globally. Every route requires authentication by default. Routes that should be public (login, register, health check) are annotated with `@AllowAnonymous()`.

### Layer 2: Resource Ownership Guards

Module-specific guards verify that the authenticated user owns the resource they are acting upon. For example:

- `SessionOwnerGuard` — verifies that a session belongs to the requesting user before allowing update or delete.
- `RoomMemberGuard` — verifies that the user is a member of the room before allowing entry.
- `GroupMemberGuard` — verifies group membership before allowing access to group data.

These guards extract the resource ID from the route parameter, query the database, and compare the owner/member to the authenticated user. They are applied at the controller method level, not globally.

### Layer 3: Friendship Verification

Social features (viewing a friend's contribution grid, sending a session invite, seeing presence status) require an active friendship relationship. The `FriendshipGuard` verifies that a bidirectional friendship exists between the authenticated user and the target user.

### Why Not RBAC (Role-Based Access Control)

The application does not have administrative roles in its initial design. There is no admin panel, no moderator role, no content that requires moderation. Every user has the same capabilities. Introducing RBAC would add complexity for a problem that does not exist. If roles are needed in the future (e.g., group admin), they can be introduced incrementally without restructuring the authorization layer.

---

# 11. Database Strategy

## PostgreSQL on Neon

### Why Neon

Neon was chosen over Supabase Postgres, PlanetScale, and self-hosted RDS for the following reasons:

- **Serverless scaling:** Neon scales compute to zero when the database is idle and scales up on demand. This reduces cost during early stages when traffic is low.
- **Branching:** Neon supports database branching (like Git branches). This allows engineers to create isolated database copies for feature development and preview deployments without managing separate instances.
- **Built-in connection pooling:** Neon includes PgBouncer, which is critical for handling many short-lived connections from a containerized backend.
- **PostgreSQL compatibility:** It is full PostgreSQL, not a custom dialect. No lock-in, no missing features.

### Connection Strategy

Two connection strings, as required by Prisma + Neon:

- **`DATABASE_URL`** — The pooled connection endpoint (hostname contains `-pooler`). Used by the application at runtime. PgBouncer in transaction mode handles connection multiplexing.
- **`DIRECT_DATABASE_URL`** — The direct, unpooled connection endpoint. Used exclusively by `prisma migrate` and `prisma db push`. Migrations require session-level features (prepared statements, advisory locks) that PgBouncer's transaction mode does not support.

### Indexing Strategy

Indexes are created based on query patterns, not speculatively. The following are the known high-frequency queries and their required indexes:

| Query Pattern | Index | Justification |
|---|---|---|
| "Get all sessions for user X on date Y" | Composite: `(userId, startedAt)` | Contribution grid, daily summary |
| "Get all goals for user X this week" | Composite: `(userId, period, startDate)` | Goal screen, weekly view |
| "Get friend list for user X" | Composite: `(userId, status)` on friendships | Friends screen, presence filtering |
| "Get contribution data for user X, last 365 days" | Composite: `(userId, date)` on daily_contributions | Contribution grid rendering |
| "Get all members of room X" | `(roomId)` on room_members | Room participant list |
| "Get unread notifications for user X" | Composite: `(userId, read, createdAt)` | Notification badge count |

Additional indexes will be added as query patterns emerge. Over-indexing wastes storage and slows writes.

### Data Lifecycle

- **Session data:** Retained indefinitely. This is the core value of the product — long-term progress tracking.
- **Chat messages:** Retained for 90 days. Room chat is ephemeral by design. Older messages are soft-deleted and hard-deleted in a nightly batch job.
- **Notifications:** Retained for 30 days. Read notifications are soft-deleted after 7 days.
- **Deleted accounts:** All user data is hard-deleted within 30 days of account deletion, per privacy requirements.

### Timestamps

All timestamps are stored as `TIMESTAMPTZ` (timestamp with timezone) in UTC. The user's timezone is stored in their profile and used exclusively for display formatting on the client. The backend never performs timezone arithmetic — it stores and queries in UTC.

---

# 12. Redis Strategy

## Upstash Redis

### Why Upstash

Upstash was chosen over ElastiCache, self-hosted Redis, and Dragonfly for the following reasons:

- **Serverless pricing:** Pay-per-command on the free/pay-as-you-go tier. No idle cost during early stages.
- **Managed:** No operational overhead. No patching, no failover management.
- **Global replication:** Upstash supports read replicas in multiple regions, useful when the application expands geographically.
- **Persistent:** Data is persisted to disk. Redis restarts do not lose cached data or job queues.

### Redis Usage Map

Redis serves four distinct purposes. Each uses a key prefix namespace to avoid collisions.

| Purpose | Key Prefix | Data | TTL |
|---|---|---|---|
| **Caching** | `cache:` | Contribution grids, analytics aggregates, user profiles | 5–60 minutes |
| **Presence** | `presence:` | Online status, current activity per user | 90 seconds (heartbeat refresh) |
| **Rate Limiting** | `rl:` | Request counters per user per endpoint | Sliding window (60s) |
| **Pub/Sub (Socket.IO)** | Managed by adapter | Cross-instance Socket.IO event distribution | N/A (ephemeral) |

### BullMQ Considerations

BullMQ is used for background jobs (see Section 17). BullMQ requires a Redis instance with `maxmemory-policy: noeviction`. On Upstash, this is the default for Fixed Price plans. The background job worker runs as a separate process within the same Railway deployment (or as a dedicated Railway service if job volume demands it).

**Critical constraint:** BullMQ is incompatible with Upstash's HTTP/REST API. It must connect via the Redis protocol (TCP/TLS) using `ioredis`. The Upstash dashboard provides a `rediss://` connection string for this purpose.

### Cache Invalidation Strategy

Cache invalidation follows a simple, predictable pattern:

- **Write-through for mutations:** When a user completes a session, the service writes to PostgreSQL and immediately invalidates (deletes) the relevant cache keys (`cache:contributions:{userId}`, `cache:analytics:{userId}`). The next read re-populates the cache.
- **TTL-based for read-heavy data:** Contribution grids and analytics aggregates have short TTLs (5 minutes). This accepts slightly stale data in exchange for dramatically reduced database load. A contribution grid that is 5 minutes stale is perfectly acceptable.
- **No cache for real-time data:** Presence status and active room state are managed in Redis but are not "cached" — they are the primary store for ephemeral real-time data. They do not have a PostgreSQL backing store.

---

# 13. WebRTC Architecture

## Purpose

WebRTC provides silent video in study rooms. The microphone is permanently disabled. Video is optional and ephemeral — never recorded, never stored.

## Signaling Server

Signaling is handled via Socket.IO on the `/rooms` namespace. No separate signaling server is required. The NestJS `RoomsGateway` handles the following signaling events:

| Event | Direction | Purpose |
|---|---|---|
| `room:join` | Client → Server | User requests to join a room |
| `room:user-joined` | Server → Room | Notify existing participants of new peer |
| `room:offer` | Client → Server → Client | SDP offer from new peer to existing peer |
| `room:answer` | Client → Server → Client | SDP answer from existing peer to new peer |
| `room:ice-candidate` | Client → Server → Client | ICE candidate exchange |
| `room:user-left` | Server → Room | Notify participants of peer departure |
| `room:camera-toggle` | Client → Server → Room | Notify participants of camera on/off |

The server acts only as a relay for signaling messages. It does not process, inspect, or store any media content.

## Topology: Mesh

For rooms of up to 6 participants, a **full mesh** topology is used. Each participant establishes a direct peer-to-peer connection with every other participant.

**Why mesh and not SFU:** An SFU (Selective Forwarding Unit) like LiveKit or mediasoup requires dedicated server infrastructure, adds latency, increases cost, and introduces a media processing dependency. For rooms of ≤ 6 people with video-only (no audio mixing required), mesh is sufficient. Each client sends one video stream and receives up to 5. Modern devices and networks handle this without issue.

**Scaling path:** If rooms grow beyond 6 participants in a future version, the architecture should migrate to an SFU. LiveKit is the recommended choice — it provides a managed SFU with an Expo-compatible SDK and handles bandwidth estimation, simulcast, and quality adaptation automatically.

## STUN and TURN

- **STUN:** Google's public STUN servers (`stun:stun.l.google.com:19302`) are used for NAT traversal. STUN is free, stateless, and sufficient for the majority of connections where both peers are behind standard NATs.
- **TURN:** A TURN relay is required when both peers are behind symmetric NATs or restrictive firewalls (approximately 10-15% of connections). Options:
  - **Twilio Network Traversal Service** — managed, pay-per-GB, zero operational overhead. Recommended for initial launch.
  - **Self-hosted Coturn** — lower per-GB cost at scale, but requires server management. Consider when TURN bandwidth exceeds $500/month on Twilio.

TURN credentials are short-lived. The backend generates time-limited TURN credentials (valid for 24 hours) and returns them to the client as part of the room join flow. This prevents credential theft and abuse.

## Microphone Policy

The microphone is **never requested** in the `getUserMedia` constraints. The media constraints are hardcoded on the client:

```
{ video: true, audio: false }
```

This is enforced at the client level. Even if a malicious client sends audio tracks, the receiving client's `RTCPeerConnection` is configured to ignore audio tracks. The server does not relay any media, so server-side audio blocking is not applicable in a mesh topology.

## Camera Permissions

Camera access is requested only when the user explicitly taps a "Turn on camera" button. The default state for all participants is camera-off. The room functions perfectly as a presence-only room where participants see each other's timer, task, and progress bar without video.

## Connection Recovery

If a peer connection drops (ICE failure, network switch), the client follows this recovery sequence:

1. Detect ICE connection state change to `disconnected` or `failed`.
2. Wait 5 seconds for automatic ICE restart.
3. If still disconnected, tear down the failed `RTCPeerConnection` and initiate a new signaling exchange with that specific peer.
4. If the server confirms the peer is still in the room, re-establish the connection.
5. If reconnection fails 3 times, remove the peer from the local UI and display "Reconnecting..." status for that participant.

The user's own timer and session are never interrupted by a peer connection failure.

---

# 14. Socket.IO Architecture

## Server Configuration

Socket.IO is integrated into the NestJS application via `@nestjs/platform-socket.io`. It runs on the same HTTP server as the REST API (same port). No separate WebSocket server is required.

The Redis Streams adapter (`@socket.io/redis-streams-adapter`) is used instead of the standard Pub/Sub adapter. The Streams adapter is more resilient — if a server instance temporarily disconnects from Redis, it can resume the stream from the last processed event instead of missing events entirely. This is critical for Upstash, where transient connection hiccups are possible.

## Namespace Design

| Namespace | Purpose | Who Connects |
|---|---|---|
| `/` (default) | Presence heartbeats, online status, friend activity broadcasts | All authenticated users |
| `/rooms` | Room lifecycle, WebRTC signaling, room state sync | Users in active rooms |
| `/chat` | Room-scoped text messaging | Users in active rooms |
| `/notifications` | Real-time notification delivery | All authenticated users |

### Why Namespaces and Not Rooms-Only

Namespaces provide logical separation of event handlers and middleware. The `/rooms` namespace has a `RoomMemberGuard` middleware that verifies room membership before allowing connection. The default namespace does not need this check. Separating concerns at the namespace level keeps the code organized and prevents accidental event leakage.

Socket.IO rooms (the grouping mechanism within a namespace) are used within each namespace for scoping. For example, within the `/rooms` namespace, each study room has a Socket.IO room identified by the room's UUID. Events emitted to a specific study room only reach participants in that room.

## Socket Authentication

Socket.IO connections are authenticated during the handshake. The client sends the session token as an `auth` parameter in the connection options. A custom `WsAuthMiddleware` extracts the token, validates it against Better Auth's session store, and attaches the authenticated user to the socket instance. If authentication fails, the connection is rejected with an `unauthorized` error before any event handlers execute.

For mobile clients, the bearer token from `expo-secure-store` is passed in the `auth` field. For web clients, the session cookie is sent automatically (Socket.IO respects cookies when connecting to the same origin).

## Presence System

Presence is built on a heartbeat model:

1. When a user connects, the default namespace handler sets a Redis key: `presence:{userId}` with a value containing `{ status: 'online', activity: null, lastSeen: timestamp }` and a TTL of 90 seconds.
2. The client sends a heartbeat event every 60 seconds. The server refreshes the Redis key's TTL.
3. If the client disconnects or stops sending heartbeats, the key expires after 90 seconds and the user is considered offline.
4. When a user starts a focus session, the presence value is updated: `{ status: 'focusing', activity: 'Study', sessionStart: timestamp }`. This is broadcast to the user's friends via Socket.IO.

### Why Heartbeat and Not Connection-Based

Connection-based presence (online when connected, offline when disconnected) is unreliable. Mobile devices frequently drop and re-establish connections (network switches, background/foreground transitions). A heartbeat with a 90-second TTL smooths over these transient disconnections. The user appears online as long as the app is actively running, regardless of brief connection interruptions.

## Reconnection Strategy

The Socket.IO client is configured with:
- **Reconnection:** Enabled.
- **Reconnection attempts:** Unlimited.
- **Reconnection delay:** Starts at 1 second, exponential backoff with a max of 30 seconds.
- **Timeout:** 20 seconds for the initial connection attempt.

On reconnection, the client re-authenticates (the `auth` parameter is re-evaluated), re-joins any rooms the user was in, and requests a state sync from the server to catch up on events missed during disconnection.

## Timer Synchronization

The active session timer runs **client-side**. The client is the source of truth for the current elapsed time. The server is notified of session start, pause, resume, and complete events, but it does not tick the timer. This ensures the timer works perfectly offline and eliminates latency-induced timer jitter.

When a user is in a silent study room, their timer progress is broadcast to other room participants every 30 seconds via the `/rooms` namespace. This is a lightweight event containing `{ userId, elapsed, totalGoal }` — enough for other participants to render a progress bar without requiring continuous streaming.

---

# 15. Offline Synchronization

## Philosophy

The application is **offline-tolerant**, not offline-first. The primary experience assumes connectivity (friends, rooms, presence require the network). However, the core solo features — timer, goal tracking, contribution logging — must function flawlessly without internet. When connectivity returns, local data synchronizes seamlessly with the server.

## Client-Side Persistence

### Web (Next.js)
- TanStack Query's `persistQueryClient` plugin stores the query cache in IndexedDB via the `@tanstack/query-persist-client-core` adapter.
- Pending mutations (goal creation, session completion) are stored in a separate IndexedDB table via a custom mutation persistence layer.
- On app load, the persisted cache hydrates TanStack Query. The user sees their last-known data immediately, even before the network is available.

### Mobile (React Native Expo)
- TanStack Query's cache is persisted to AsyncStorage (or MMKV for performance) via the same `persistQueryClient` plugin.
- Auth tokens are in `expo-secure-store` (separate from the query cache for security).
- Active timer state is persisted to AsyncStorage every 30 seconds to survive app force-kills.

## Mutation Queue

When the device is offline and the user performs a write action (completes a session, creates a goal, logs water intake), the mutation is:

1. Applied optimistically to the local TanStack Query cache (the UI updates instantly).
2. Serialized and stored in a persistent mutation queue (IndexedDB on web, AsyncStorage on mobile).
3. When connectivity returns (detected via `navigator.onLine` on web, `@react-native-community/netinfo` on mobile), the queue replays mutations in order against the server.
4. If a mutation fails (e.g., conflict), the error is surfaced to the user and the optimistic update is rolled back.

## Conflict Resolution

The application uses **Last-Write-Wins (LWW)** with server timestamps for conflict resolution. This is chosen because:

- The data model is single-user-owned. A user's goals, sessions, and wellness entries are never concurrently edited by another user. The only conflict scenario is the same user editing from two devices simultaneously.
- LWW is simple to implement, reason about, and debug. CRDTs and operational transforms are powerful but introduce complexity disproportionate to the conflict probability.

Each mutation includes a `clientTimestamp` (device clock) and the server applies its own `serverTimestamp` on receipt. If two conflicting writes arrive, the one with the later `clientTimestamp` wins. If client clocks are unreliable (skewed), the server timestamp is used as the tiebreaker.

**Exception — Append-only data:** Session logs and water intake entries are append-only. They cannot conflict because each entry is a new record, not an update to an existing record. They are simply merged.

## Network Detection

- **Web:** `navigator.onLine` API + `online`/`offline` window events. Additionally, the TanStack Query `onlineManager` is configured to reflect this state, automatically pausing and resuming queries and mutations.
- **Mobile:** `@react-native-community/netinfo` provides reliable network state with connection type (wifi, cellular, none) and reachability checks.

---

# 16. Notification System

## Architecture

The notification system has three delivery channels:

| Channel | Technology | When Used |
|---|---|---|
| Push Notification | Expo Push API → FCM/APNs | App is closed or backgrounded |
| In-App Real-time | Socket.IO `/notifications` | App is open and connected |
| Email | Resend | Weekly reports, account events (password reset) |

### Why Expo Push API and Not Direct FCM

The Expo Push API abstracts away the differences between FCM (Android) and APNs (iOS). The backend sends a single HTTP request to Expo's push endpoint with an `ExpoPushToken`, and Expo routes it to the correct platform. This eliminates the need to manage FCM credentials and APNs certificates separately, manage platform-specific payload formats, and handle delivery receipts from two different services.

### Push Notification Flow

1. Mobile app registers with OS for push permission on first launch.
2. App calls `Notifications.getExpoPushTokenAsync()` to get an `ExpoPushToken`.
3. Token is sent to the backend and stored in the `devices` table, associated with the user.
4. When the backend needs to notify a user, the `NotificationsService` looks up all device tokens for that user.
5. The notification is enqueued as a BullMQ job (`notification:push` queue).
6. The notification worker picks up the job, formats the payload, and sends it to the Expo Push API.
7. Expo delivers to FCM/APNs. Delivery receipts are polled and logged.

### Notification Types and Triggers

| Type | Trigger | Channel | Example Copy |
|---|---|---|---|
| Friend Activity | Friend starts a session | Push + In-App | "Your friend started studying." |
| Goal Reminder | User's daily goal is incomplete at a configured reminder time | Push | "Looks like today's goal is still waiting." |
| Session Invite | Friend invites user to a study room | Push + In-App | "Sarah invited you to focus together." |
| Streak Warning | End of day approaching with no session logged | Push | "Future you would probably appreciate 30 focused minutes." |
| Weekly Report | Sunday evening (user timezone) | Push + Email | "Your weekly report is ready." |
| System | Account events, updates | Push + Email | "Your password was changed." |

### Reminder Copy System

Reminder messages are stored as a curated array of strings in the shared package, categorized by type and tone. The notification worker selects from this pool using a weighted random selection that avoids repeating the same message within a 7-day window. The copy is never auto-generated — every message is hand-written to maintain the product's human, warm tone.

### Quiet Hours

Users can configure quiet hours (e.g., 10 PM to 8 AM) in their notification preferences. Push notifications during quiet hours are suppressed entirely — they are not queued and delayed, they are skipped. The rationale: a reminder at 3 AM about an incomplete goal is counterproductive. The user should not feel guilt outside their productive hours.

---

# 17. Background Jobs

## BullMQ

BullMQ is used for all background processing. It runs as a separate worker process alongside the NestJS API process within the same Railway deployment.

### Why BullMQ and Not Agenda, pg-boss, or Cron

- **BullMQ** is Redis-backed, providing sub-second job pickup latency. `pg-boss` polls PostgreSQL, adding unnecessary load to the primary database.
- **BullMQ** supports delayed jobs, repeatable jobs (cron), rate limiting, retries with backoff, job prioritization, and concurrency control — all features this application needs.
- **Agenda** is MongoDB-dependent. Introducing MongoDB alongside PostgreSQL is unjustified.
- Raw cron (node-cron) lacks persistence, retry logic, and job visibility. If the process crashes mid-job, work is lost.

### Job Queues

| Queue | Job Type | Schedule | Priority |
|---|---|---|---|
| `notifications` | Push notification dispatch | On-demand | High |
| `emails` | Email delivery via Resend | On-demand | Medium |
| `analytics` | Daily analytics aggregation per user | Daily at midnight UTC | Low |
| `reports` | Weekly report generation | Sunday 18:00 user-local-time | Low |
| `streaks` | Streak calculation and contribution grid update | Daily at 00:05 user-local-time | Medium |
| `cleanup` | Stale session cleanup, old notification purge, expired chat deletion | Daily at 03:00 UTC | Low |

### Retry Strategy

Failed jobs are retried with exponential backoff: 1s → 5s → 30s → 2m → 10m. After 5 attempts, the job is moved to the dead-letter queue. Dead-letter jobs trigger a Sentry alert for investigation.

### Worker Deployment

The BullMQ worker runs in the same Docker container as the API, started as a separate Node.js process. This simplifies deployment — one container, two processes. If job volume grows to the point where the worker competes with the API for CPU/memory, the worker can be extracted to a dedicated Railway service by changing one Dockerfile and one deploy command. No code changes required.

---

# 18. Logging Strategy

## Pino

Pino is the structured logging library for the NestJS backend. It is chosen over Winston for its significantly lower overhead — Pino is the fastest Node.js logger by a wide margin, using worker threads for log serialization to avoid blocking the event loop.

### Log Format

All logs are structured JSON. Every log entry includes:

| Field | Source | Purpose |
|---|---|---|
| `timestamp` | Pino | When the event occurred |
| `level` | Pino | info, warn, error, debug |
| `correlationId` | CorrelationIdMiddleware | Traces a request across all log entries |
| `userId` | AuthGuard | Which user triggered the event |
| `module` | Logger context | Which NestJS module emitted the log |
| `message` | Developer | Human-readable description |
| `duration` | LoggingInterceptor | Request/response time in ms |
| `error` | Exception filter | Error details (stack trace for errors only) |

### Log Levels by Environment

| Environment | Level | Rationale |
|---|---|---|
| Development | `debug` | Maximum visibility for debugging |
| Staging | `info` | Moderate visibility for integration testing |
| Production | `info` | Balance between visibility and noise |

### Log Destination

In production, Pino writes to `stdout`. Railway captures `stdout` and provides a log viewer with search and filtering. Logs are retained by Railway for 7 days. For longer retention or advanced querying, logs can be drained to a service like Axiom or Datadog via Railway's log drain feature. This is deferred until the team needs it.

---

# 19. Monitoring Strategy

## Sentry

Sentry is used for **error tracking and crash reporting** across all three applications (web, mobile, API).

### Integration Points

| Application | SDK | What It Captures |
|---|---|---|
| `apps/web` | `@sentry/nextjs` | Unhandled exceptions, React error boundaries, performance transactions |
| `apps/mobile` | `@sentry/react-native` | Native crashes, JS exceptions, ANRs (Application Not Responding) |
| `apps/api` | `@sentry/node` | Unhandled exceptions from the GlobalExceptionFilter, BullMQ job failures |

### Alert Rules

- **P0 (Immediate):** Error rate exceeds 5% of requests in a 5-minute window. Alert via Slack/Discord.
- **P1 (Urgent):** New error type seen for the first time. Alert via email.
- **P2 (Monitor):** Error count for a known issue exceeds 100 in 24 hours. Alert via weekly digest.

## PostHog

PostHog is used for **product analytics**, not engineering metrics. It tracks user behavior to validate product hypotheses.

### What Is Tracked

- **Events:** session_started, session_completed, goal_created, goal_completed, room_joined, friend_added, contribution_grid_viewed.
- **Properties:** activity_type, session_duration, goal_period, device_platform.
- **Never tracked:** Personal data, session content, chat messages, video usage patterns.

### Why PostHog and Not Amplitude or Mixpanel

PostHog is open-source, self-hostable (future option), has a generous free tier (1M events/month), and provides session recordings, feature flags, and A/B testing in a single platform. Amplitude and Mixpanel are more expensive and require separate tools for feature flags.

---

# 20. Security Strategy

## Transport Security

All communication uses TLS. HTTP connections are redirected to HTTPS. WebSocket connections use WSS. Vercel and Railway enforce TLS by default on their managed domains.

## HTTP Security Headers (Helmet)

The NestJS application uses Helmet to set the following headers:

| Header | Value | Purpose |
|---|---|---|
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Force HTTPS |
| `X-Content-Type-Options` | `nosniff` | Prevent MIME sniffing |
| `X-Frame-Options` | `DENY` | Prevent clickjacking |
| `X-XSS-Protection` | `0` | Disabled (modern browsers use CSP instead) |
| `Content-Security-Policy` | Strict policy | Prevent XSS, inline script injection |

## CORS

CORS is configured to whitelist:
- The production web domain.
- The Expo development server origin (development only).
- No wildcard (`*`) origins in staging or production.

## Rate Limiting

Rate limiting is implemented via `@nestjs/throttler` backed by Redis. Limits are applied per-user (authenticated) or per-IP (unauthenticated).

| Endpoint Category | Limit | Window |
|---|---|---|
| Authentication (login, register) | 5 requests | 60 seconds |
| General API | 100 requests | 60 seconds |
| Session operations (start, complete) | 20 requests | 60 seconds |
| Friend requests | 10 requests | 60 seconds |
| Notification reads | 200 requests | 60 seconds |

## Input Validation

All user input is validated using Zod schemas at the controller level via the `ZodValidationPipe`. Input that fails validation is rejected with a 400 response containing field-level error details. No unvalidated input ever reaches the service layer.

## SQL Injection Prevention

Prisma uses parameterized queries exclusively. Raw SQL queries (`$queryRaw`) are prohibited in the codebase. This is enforced via an ESLint rule that flags any use of `$queryRaw` or `$executeRaw`.

## XSS Prevention

React's JSX escaping handles the majority of XSS vectors. `dangerouslySetInnerHTML` is prohibited via an ESLint rule. The Content-Security-Policy header blocks inline scripts. User-generated content (chat messages, goal titles) is stored as plaintext and rendered as text nodes, never as HTML.

## CSRF Protection

Web sessions use `SameSite=Lax` cookies, which prevent CSRF for state-changing requests originating from cross-site forms. This is sufficient for an application that does not embed forms on third-party sites. A CSRF token is not required when `SameSite=Lax` is enforced and all mutations use POST/PUT/DELETE (not GET).

## Password Security

Better Auth handles password hashing using bcrypt with a cost factor of 12. The application never stores plaintext passwords, never logs passwords, and never returns password hashes in API responses.

## Secrets Management

- **Development:** `.env` file (gitignored, `.env.example` committed as a template).
- **Staging/Production:** Environment variables managed via Vercel (web), Railway (API), and Expo (mobile build-time).
- Secrets are never committed to the repository. A pre-commit hook (via Husky) scans for common secret patterns (API keys, connection strings) and blocks the commit if found.

---

# 21. Performance Strategy

## Caching Layers

```
Client (TanStack Query in-memory cache)
        ↓ cache miss
Redis (hot data, 5–60 min TTL)
        ↓ cache miss
PostgreSQL (source of truth)
```

### What Is Cached in Redis

| Data | TTL | Invalidation |
|---|---|---|
| Contribution grid (365 days of data) | 5 min | On session completion |
| Analytics aggregates (weekly/monthly) | 15 min | On daily aggregation job |
| User profile (display name, avatar URL) | 30 min | On profile update |
| Friend list | 10 min | On friend add/remove |

### What Is NOT Cached

- Active session state (source of truth is the client timer).
- Goals in progress (frequently mutated, caching would cause stale reads).
- Chat messages (real-time, no caching benefit).

## Database Query Optimization

- **No N+1 queries:** Prisma's `include` is used judiciously. The `select` option is preferred to fetch only required fields.
- **Pagination:** Cursor-based pagination is used for all list endpoints (sessions, notifications, friends). Offset-based pagination degrades at scale because the database must scan and discard rows. Cursor-based pagination uses an indexed `WHERE id > cursor` clause, which is constant-time.
- **Contribution grid query:** The contribution grid requires 365 days of daily aggregated data. This is pre-aggregated by the nightly `streaks` BullMQ job into a `daily_contributions` table. The grid endpoint reads from this table with a single indexed query, not from raw session data.

## Frontend Performance

- **Code splitting:** Next.js App Router splits by route automatically. Heavy components (analytics charts, contribution grid) are loaded with `React.lazy` and `Suspense`.
- **Image optimization:** All user avatars are uploaded to Cloudinary and served via Cloudinary's transformation URLs (automatic format, quality, and size optimization). No images are served from the application server.
- **Bundle size:** Monitored via `@next/bundle-analyzer`. Any new dependency exceeding 50KB gzipped requires team review.
- **Virtualization:** Long lists (notification history, session history) use `react-window` (web) or `FlashList` (mobile) to render only visible items.

## Socket.IO Optimization

- **Binary encoding:** Socket.IO is configured to use `msgpack` parser instead of JSON. This reduces payload size by approximately 30% for structured data.
- **Selective broadcasting:** Presence updates are broadcast only to the user's friends, not to all connected clients. The server maintains a friendship map in memory (refreshed from Redis every 60 seconds) to determine broadcast targets.
- **Heartbeat tuning:** Ping interval is set to 25 seconds, ping timeout to 20 seconds. This balances battery life (fewer keep-alive packets) against presence accuracy.

---

# 22. Scalability Strategy

## Growth Stages

### Stage 1: 10–1,000 Users

**Infrastructure:**
- 1 Railway instance (512MB RAM, 1 vCPU) for the API + worker.
- Neon Free Tier (0.5 compute units, 512MB storage).
- Upstash Free Tier (10K commands/day).
- Vercel Hobby or Pro for the web app.

**What works:** Everything. A single NestJS instance handles the load comfortably. PostgreSQL queries are fast without specialized indexing. Redis is barely used. Socket.IO manages a few hundred concurrent connections without the Redis adapter.

**Action required:** None. Focus on product-market fit.

### Stage 2: 1,000–10,000 Users

**Infrastructure:**
- 1–2 Railway instances (1GB RAM, 2 vCPU).
- Neon Pro (auto-scaling compute, 10GB storage).
- Upstash Pay-As-You-Go (up to 10K commands/day is unlikely to be exceeded here).

**What changes:**
- Enable the Socket.IO Redis Streams adapter. With 2 Railway instances behind a load balancer, Socket.IO needs Redis to distribute events across instances.
- Add database indexes identified in Section 11. Before this point, table scans are fast because tables are small.
- Enable Redis caching for the contribution grid and analytics endpoints. Before this point, direct PostgreSQL queries are fast enough.

**Bottleneck:** Database connection count. Neon's pooler handles this, but monitor `pg_stat_activity` for connection exhaustion.

### Stage 3: 10,000–100,000 Users

**Infrastructure:**
- 3–5 Railway instances with auto-scaling.
- Neon Pro with read replicas enabled.
- Upstash Fixed Price plan (required for BullMQ workload).

**What changes:**
- Route read-heavy queries (contribution grid, analytics, friend lists) to Neon read replicas. Write queries remain on the primary. This is configured at the Prisma client level using Prisma's `$extends` API or by instantiating separate Prisma clients for read and write.
- Separate the BullMQ worker into its own Railway service. At this scale, background jobs (especially weekly report generation for 100K users) compete with the API for CPU.
- Implement CDN caching for static assets and API responses that are public (e.g., app configuration, feature flags).

**Bottleneck:** TURN server bandwidth for WebRTC. If 10% of users use video rooms, that is 10,000 concurrent video streams. Twilio TURN costs escalate. Evaluate self-hosted Coturn on a dedicated VPS.

### Stage 4: 100,000–1,000,000 Users

**Infrastructure:**
- 10+ API instances with auto-scaling.
- Neon or migrate to a dedicated PostgreSQL cluster (RDS) for predictable performance.
- Dedicated Redis cluster (Upstash Pro or self-managed).
- SFU for video rooms (LiveKit Cloud or self-hosted).

**What changes:**
- Migrate video rooms from mesh to an SFU (LiveKit). Mesh does not scale beyond 6 participants, and even at 6, it strains mobile device resources. An SFU receives one stream from each participant and forwards it to others, reducing client-side bandwidth requirements.
- Introduce database partitioning for the `sessions` and `daily_contributions` tables. Partition by `userId` hash to distribute load across storage nodes.
- Evaluate extracting the Notification module into a standalone service if notification volume causes queue backlogs.
- Introduce a dedicated Socket.IO cluster (separate from the API) if WebSocket connection counts exceed what the API instances can sustain alongside REST traffic.

**What stays the same:** The monorepo structure. The NestJS module architecture. The Prisma data access layer. The client application architecture. The deployment pipeline. The vast majority of the codebase does not change — only the infrastructure beneath it scales.

---

# 23. Deployment Strategy

## Environment Separation

| Environment | Purpose | Infrastructure |
|---|---|---|
| **Development** | Local development | Docker Compose (Postgres + Redis), `pnpm dev` |
| **Staging** | Pre-production testing, PR previews | Railway Preview Environments, Vercel Preview Deployments, Neon branches |
| **Production** | Live users | Railway Production, Vercel Production, Neon Production |

## Docker Strategy

### Development

`docker-compose.yml` at the repository root provides local PostgreSQL and Redis instances. Developers run the NestJS API, Next.js web app, and Expo dev server directly on their machine (via `turbo dev`). Docker is only used for database and cache services locally — not for the application itself during development.

### Production

The NestJS API is containerized with a multi-stage Dockerfile:

```
Stage 1 (Builder): Install dependencies, generate Prisma client, build TypeScript.
Stage 2 (Runner): Copy compiled output, node_modules (production only), start with node.
```

The final image is minimal (~150MB) because it excludes devDependencies, TypeScript source, and build tooling.

Turborepo's `turbo prune --scope=api` generates a pruned monorepo containing only `apps/api` and its transitive package dependencies. This pruned output is the Docker build context, ensuring the Docker image does not contain web or mobile application code.

## CI/CD Pipeline (GitHub Actions)

### On Pull Request

1. **Lint:** `turbo lint` — runs ESLint across all packages.
2. **Type Check:** `turbo typecheck` — runs `tsc --noEmit` across all packages.
3. **Unit Tests:** `turbo test` — runs Jest across all packages.
4. **Build:** `turbo build` — builds all applications and packages. Validates that the build succeeds.
5. **Integration Tests:** Runs Supertest tests against the API with a temporary PostgreSQL instance (GitHub Actions service container).
6. **E2E Tests (web):** Playwright tests against the built Next.js application.

All steps leverage Turborepo's remote cache (Vercel Remote Cache) to skip rebuilding unchanged packages.

### On Merge to Main

1. All PR checks pass.
2. **Deploy Web:** Vercel automatically deploys from the `main` branch.
3. **Deploy API:** GitHub Actions builds the Docker image, pushes to GitHub Container Registry, and triggers a Railway deployment.
4. **Database Migration:** `prisma migrate deploy` runs as a pre-deploy step in the Railway deployment pipeline.

### Rollback Strategy

- **Web (Vercel):** Instant rollback to the previous deployment via the Vercel dashboard. Zero downtime.
- **API (Railway):** Railway supports instant rollback to any previous deployment. If the new deployment fails health checks, Railway automatically rolls back.
- **Database:** Prisma migrations are forward-only. Rollback migrations must be written manually and tested in staging before production. Destructive migrations (column drops, table drops) are deferred by one release cycle — the previous code version must work with the new schema.

---

# 24. Disaster Recovery

## Data Backup

- **PostgreSQL (Neon):** Neon provides automatic point-in-time recovery (PITR) with a configurable retention window (default: 7 days on Pro). The database can be restored to any point within the retention window. No additional backup infrastructure is required.
- **Redis (Upstash):** Redis data is ephemeral cache and real-time state. It is not backed up. If Redis is completely wiped, the application recovers gracefully — caches rebuild on the next read, presence resets within 90 seconds, BullMQ jobs in the dead-letter queue are lost (acceptable).
- **File Storage (Cloudinary):** Cloudinary manages its own redundancy and backups. Uploaded images (avatars) are stored with Cloudinary's built-in durability guarantees.

## Recovery Time Objectives

| Component | RTO (Recovery Time Objective) | RPO (Recovery Point Objective) |
|---|---|---|
| Web (Vercel) | < 1 minute (rollback) | 0 (no data) |
| API (Railway) | < 5 minutes (rollback) | 0 (stateless) |
| Database (Neon) | < 30 minutes (PITR) | < 1 minute (WAL-based) |
| Redis (Upstash) | < 5 minutes (auto-recovery) | Ephemeral (acceptable loss) |

## Failure Scenarios

| Scenario | Impact | Recovery |
|---|---|---|
| API crash | Active sessions continue locally (offline-tolerant). Push notifications delayed. | Railway auto-restarts the container. Health check triggers auto-rollback if recurring. |
| Database unavailable | Reads served from TanStack Query cache + Redis. Writes queued offline. | Neon auto-recovers. If prolonged, restore from PITR. |
| Redis unavailable | No caching (all reads hit DB). No real-time presence. Socket.IO falls back to single-instance mode. | Upstash auto-recovers. Application continues with degraded (but functional) performance. |
| Vercel outage | Web application unavailable. | Mobile app continues functioning. No action possible — wait for Vercel recovery. |

---

# 25. Risks

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| **Better Auth immaturity** — newer library, smaller community than NextAuth | Medium | High | Pin to a stable version. Wrap auth calls in an abstraction that could be swapped to another provider without rewriting the application. |
| **Upstash limitations under load** — serverless Redis may have latency spikes or connection limits | Medium | Medium | Monitor p99 latency. If Upstash becomes a bottleneck, migrate to a dedicated Redis instance on Railway (one environment variable change). |
| **WebRTC NAT traversal failures** — some enterprise networks block UDP entirely | Low | Medium | TURN relay is the fallback. Monitor ICE failure rates. If > 20%, investigate additional TURN server regions. |
| **Neon cold starts** — Neon scales to zero, and the first query after idle may be slow | Low | Low | Disable scale-to-zero in production (Neon Pro setting). Alternatively, schedule a keep-alive query every 5 minutes. |
| **Expo SDK breaking changes** — Expo SDK upgrades can introduce regressions | Medium | Medium | Pin to a specific Expo SDK version. Upgrade only when a new SDK is validated in staging. |
| **Socket.IO at scale** — Socket.IO's overhead per connection is higher than raw WebSockets | Low | Medium | Socket.IO is sufficient to 100K concurrent connections with proper Redis adapter configuration. Beyond that, evaluate migrating real-time to a dedicated service (e.g., Soketi, Centrifugo). |

---

# 26. Engineering Trade-offs

### Modular Monolith vs. Microservices
- **Chose:** Modular monolith.
- **Trade-off:** Gives up independent service deployment in exchange for drastically simpler development, testing, and debugging. A single deployment means shared process memory, no network serialization overhead between modules, and transactional consistency across domains. The modules are structured to allow extraction if needed.

### REST vs. GraphQL
- **Chose:** REST.
- **Trade-off:** Gives up flexible client-driven queries in exchange for simplicity, native HTTP caching, and straightforward debugging (every endpoint is a URL you can curl). The application's data fetching patterns are well-known at design time — there are no polymorphic, deeply nested queries that justify GraphQL's complexity.

### Mesh WebRTC vs. SFU
- **Chose:** Mesh (initially).
- **Trade-off:** Gives up support for large rooms (>6) in exchange for zero media server infrastructure, zero media processing cost, and simpler implementation. The trade-off is explicitly time-bound: migrate to an SFU when room sizes or user count demand it.

### Last-Write-Wins vs. CRDTs
- **Chose:** Last-Write-Wins.
- **Trade-off:** Gives up automatic conflict resolution for concurrent edits in exchange for simplicity. The risk of data loss from concurrent multi-device edits is low because the data is single-user-owned and most writes are append-only (sessions, water intake). The cost of implementing CRDTs across the stack is disproportionate to the probability of conflicts.

### Expo Managed vs. Bare Workflow
- **Chose:** Expo Managed with Dev Builds.
- **Trade-off:** Gives up full native control in exchange for faster development, OTA updates, and simplified build/deploy (EAS). Dev Builds allow installing native modules (WebRTC, FCM) without ejecting. If a future native requirement is incompatible with Expo, ejection is possible but costly.

### Pino vs. Winston
- **Chose:** Pino.
- **Trade-off:** Pino's API is less feature-rich than Winston's (no built-in transports for file rotation, Elasticsearch, etc.). In exchange, Pino is 5–10x faster and does not block the event loop during log serialization. Since logs are written to stdout and captured by Railway, Pino's transport limitations are irrelevant.

---

# 27. Future Expansion

### Phase 2: Platform Expansion
- **Desktop application** (Electron or Tauri) sharing the web codebase. A menu-bar app for macOS/Windows that provides timer controls and presence display without opening a browser.
- **iPad / Tablet optimization** via responsive layouts in the web application.

### Phase 3: Integrations
- **GitHub integration:** Detect completed pull requests and automatically log a contribution entry.
- **Calendar integration:** Import blocked focus time from Google Calendar or Outlook. Auto-create goals from calendar events.
- **Spotify integration:** Display "currently listening" in study rooms (optional, privacy-controlled).

### Phase 4: Advanced Focus
- **Website/App blocking:** A companion browser extension or OS-level tool that blocks distracting websites during active focus sessions.
- **Smart reminders:** Use session history patterns to suggest optimal focus times ("You tend to be most productive at 10 AM on Tuesdays").

### Phase 5: Infrastructure Evolution
- **SFU migration:** Move from WebRTC mesh to LiveKit SFU when rooms regularly exceed 6 participants.
- **Database sharding:** If session data exceeds single-node PostgreSQL capacity, shard by `userId` hash.
- **Multi-region deployment:** Deploy API instances in US-East and EU-West. Use Neon's cross-region read replicas. Route users to the nearest instance via Cloudflare.
- **Self-hosted analytics:** Migrate PostHog to a self-hosted instance for full data ownership and cost control.

### Architectural Invariants (Things That Should Never Change)

Regardless of scale:
- TypeScript everywhere. No JavaScript files.
- Zod as the single source of validation truth.
- Feature-first module organization.
- Offline-tolerant client architecture.
- No microphone in study rooms. Ever.
- No engagement-optimizing analytics. Ever.
- The user's data belongs to the user.

---

*End of Software Architecture Document.*
