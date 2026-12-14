# Grove — PrismaService Startup Runtime Fix

## 1. Root Cause

Running `npm run dev:local` (or `npm --workspace=@grove/api run dev`) executed `@grove/api` via `tsx watch src/main.ts` (`apps/api/package.json`).

`tsx` delegates TypeScript transpilation to `esbuild`. While `esbuild` honors `"experimentalDecorators": true` in `packages/config-typescript/nestjs.json`, **`esbuild` does not support `"emitDecoratorMetadata": true`**, so it never emits `Reflect.metadata("design:paramtypes", [...])` onto NestJS classes.

Because `PrismaService` (and the rest of `@grove/api`'s NestJS controllers, services, guards, and filters) relied on `design:paramtypes` metadata for constructor dependency injection:

1. NestJS's `Injector.resolveConstructorParams` resolved `0` dependencies for `PrismaService` when launched under `tsx`.
2. NestJS invoked `new PrismaService()` with `configService === undefined`.
3. Accessing `this.configService.get("DATABASE_URL", { infer: true })` at `apps/api/src/modules/database/prisma.service.ts:20` threw:
   ```text
   TypeError: Cannot read properties of undefined (reading 'get')
       at new PrismaService (apps/api/src/modules/database/prisma.service.ts:20:44)
   ```
4. Note why `node dist/main.js` and Jest (`ts-jest`) had already passed earlier: both `tsc` (`packages/config-typescript/nestjs.json`) and `ts-jest` properly emit `__metadata("design:paramtypes", [ConfigService])`, whereas `tsx` in `dev` mode stripped it.

*(Confirmed: `ConfigModule.forRoot({ isGlobal: true, validate: validateEnv, envFilePath: ["../../.env", ".env"] })` in `apps/api/src/app.module.ts`, `DatabaseModule` export/import wiring, `packages/config-typescript/nestjs.json` settings, and Prisma 7 `PrismaPg` initialization in `packages/database/src/index.ts` were all configured correctly.)*

---

## 2. Exact Files Modified / Added

- **Added:** `apps/api/scripts/dev.mjs` — compiles `@grove/api` cleanly with `tsc -p tsconfig.json`, starts `tsc --watch --preserveWatchOutput -p tsconfig.json`, and runs `node --watch dist/main.js` so NestJS development always executes `tsc`-compiled JavaScript with full `emitDecoratorMetadata` (`design:paramtypes`).
- **Modified:** `apps/api/package.json` — replaced `"dev": "tsx watch src/main.ts"` with `"dev": "node scripts/dev.mjs"`.
- **Modified:** `apps/api/src/modules/database/prisma.service.ts` — added explicit `@Inject(ConfigService)` parameter decorator to `PrismaService`'s constructor and added explicit fail-fast error checks if `configService` or `DATABASE_URL` is missing (without swallowing or bypassing startup errors).
- **Modified:** `scripts/dev-local.mjs` — replaced `spawn(cmd, args, { shell: true })` calls with single command strings to eliminate Node.js `DEP0190` deprecation warnings during local development startup.
- **Modified:** `apps/web/next.config.ts` — added `allowedDevOrigins: ["127.0.0.1", "localhost"]` for Next.js 15 dev cross-origin safety.

---

## 3. Explanation of the Correction

1. **Compiler-backed NestJS watch runner (`apps/api/scripts/dev.mjs`):**
   Switching `@grove/api`'s `dev` script from `tsx watch` (`esbuild`) to `tsc --watch` + Node's built-in `--watch dist/main.js` guarantees that **all** NestJS modules, services, controllers, guards, and filters (`PrismaService`, `AuthService`, `BetterAuthGuard`, `UsersService`, `ActivitiesService`, `SessionsService`, `ContributionsService`, etc.) retain emitted `design:paramtypes` metadata at runtime in development just as they do in production (`npm run start`) and tests (`jest`). No extra runtime compiler dependencies were introduced.
2. **Explicit DI guard on `PrismaService` (`apps/api/src/modules/database/prisma.service.ts`):**
   Adding `@Inject(ConfigService)` explicitly declares the constructor injection token even in environments without type metadata reflection, and explicit null guards ensure any future DI or configuration omission fails loudly with a clear diagnostic message instead of an opaque `Cannot read properties of undefined`. `PrismaPg` + `pg.Pool` initialization in `createPrismaClient(databaseUrl)` remains driven exclusively by Zod-validated `DATABASE_URL`.

---

## 4. Test Commands and Actual Results

All checks below were executed after the edits above:

| Check | Command | Exit Code | Actual Result |
| :--- | :--- | :--- | :--- |
| Prisma schema validation | `npm run db:validate` | `0` | `The schema at prisma\schema.prisma is valid` |
| Monorepo typecheck | `npm run typecheck` | `0` | `Tasks: 6 successful, 6 total` (`@grove/shared`, `@grove/database`, `@grove/web`, `@grove/api`) |
| Monorepo build | `npm run build` | `0` | `Tasks: 4 successful, 4 total`; Next.js `15.5.29` built `/`, `/login`, `/signup`, `/session`, `/history` *(note: an initial sandbox run hit a transient Windows `EPERM` on `.next` `mkdir`; retry in sandbox succeeded cleanly)* |
| API unit + PostgreSQL E2E tests | `node scripts/run-e2e-suite.mjs` | `0` | `Test Suites: 2 passed, 2 total`; `Tests: 8 passed, 8 total` (`session-time.spec.ts` + `vertical-slice.e2e.spec.ts` against PostgreSQL on `localhost:51214`) |
| Live `npm run dev:local` API & Web connectivity probe | `node <scratch>/probe-dev-local.mjs` | `0` | Verified `dev:local` PostgreSQL + `@grove/api` (`scripts/dev.mjs`) + `@grove/web` (`next dev`) end-to-end |
| Live 11-step full-stack acceptance check | `node scripts/verify-live-acceptance.mjs` | `0` | `STEP 1 PASS` .. `STEP 11 PASS` (signup, login, dashboard, Study start/pause/resume/complete 135s, refresh persistence, `/history`, `DailyContribution` updated) |

---

## 5. API Startup Result

During `npm run dev:local`, `@grove/api` (`node scripts/dev.mjs`) started without any DI error, initialized `ConfigModule`, `DatabaseModule` (`Connected to PostgreSQL via @prisma/adapter-pg`), `AuthModule`, and all route modules, and answered direct HTTP probes:

- `GET http://localhost:3001/api/v1/health` → `200` `{"status":"ok","database":"connected","timestamp":"2026-12-14T22:29:55.662Z"}`
- `GET http://localhost:3001/api/v1/me` (unauthenticated) → `401` `{"error":{"code":"UNAUTHORIZED","message":"Authentication required","correlationId":"..."}}`

---

## 6. Frontend Connectivity Result

With Next.js (`@grove/web` on port `3000`) and NestJS (`@grove/api` on port `3001`) running together via `npm run dev:local`:

- `GET http://localhost:3000/` → `200`
- `GET http://localhost:3000/api/v1/me` (proxied through Next.js `rewrites()` to NestJS `http://localhost:3001/api/v1/me`) → `401` `{"error":{"code":"UNAUTHORIZED","message":"Authentication required","correlationId":"..."}}`
- `ECONNREFUSED` errors in logs: `false` (none).
- Full authenticated browser flow (`verify-live-acceptance.mjs`) passed all 11 acceptance steps against `http://localhost:3000` → `http://localhost:3001` → PostgreSQL (`localhost:51214`).

---

## 7. Remaining Warnings

1. **Node `DEP0190` warning (`shell: true` with args array):**
   - Eliminated in `scripts/dev-local.mjs` (`HAS_DEP0190_WARNING: false` verified during live `dev:local` run) and avoided entirely in `apps/api/scripts/dev.mjs`.
   - Still present in `scripts/run-e2e-suite.mjs` (`spawn("npx", ["prisma", "migrate", "deploy"], { shell: true })`), which is a test-runner helper script and does not affect runtime startup.
2. **Next.js `allowedDevOrigins` warning:**
   - Added `allowedDevOrigins: ["127.0.0.1", "localhost"]` to `apps/web/next.config.ts` so local loopback dev origins are explicitly allowed.
3. **Next.js non-standard `NODE_ENV` warning in `verify-live-acceptance.mjs`:**
   - `verify-live-acceptance.mjs` sets `NODE_ENV=test` while running `next start` so the API runs cleanly in test-friendly Pino log mode; Next.js prints a standard advisory (`You are using a non-standard "NODE_ENV" value in your environment`). This only occurs in that test script, not in `npm run dev:local`.
