# Grove

**Grow together. Quietly.**

Grove is a real-time accountability platform designed to reduce procrastination through calm, witnessed focus.

---

## Monorepo Architecture

- `apps/api` — NestJS 11 modular monolith (`@nestjs/core@11.2.12`, Better Auth `1.7.29`, Pino logging, Zod validation, URI versioning `/api/v1`)
- `apps/web` — Next.js 15 (`15.5.29`) + React 19 (`19.3.1`) + Tailwind CSS v4 (`4.3.5`) + TanStack Query + Zustand
- `packages/database` — Prisma `7.10.1` schema, migrations, `prisma.config.ts`, and `@prisma/adapter-pg` client wrapper
- `packages/shared` — Shared Zod schemas, TypeScript DTOs, constants, and deterministic session timeline / midnight-split utilities
- `packages/config-typescript` — Shared TypeScript base configurations
- `docs/` — Canonical architecture, design, UX, and audit specifications

---

## Setup & Environment Variables

1. Copy the environment template (never commit `.env`):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Install workspace dependencies:
   ```powershell
   npm install
   ```
3. Generate Prisma Client and build shared packages:
   ```powershell
   npm run db:generate
   npm run build
   ```

---

## Database & Migrations

### Option A: Docker PostgreSQL (Recommended when Docker is installed)
```powershell
docker compose up -d postgres
npm run db:migrate:deploy
```

### Option B: Built-in Local PostgreSQL (`@prisma/dev`, no Docker required)
If Docker or native PostgreSQL is unavailable on the workstation, run the bundled Prisma 7 local PostgreSQL server:
```powershell
npm run dev:local
```
`npm run dev:local` starts the persistent local PostgreSQL server on `localhost:51214`, runs `prisma migrate deploy` (including all PostgreSQL `CHECK` constraints in `packages/database/prisma/migrations/`), and boots both `apps/api` (`http://localhost:3001`) and `apps/web` (`http://localhost:3000`).

---

## Development & Verification Commands

- **Start full local stack (DB + API + Web):** `npm run dev:local`
- **Start apps against external/Docker PostgreSQL:** `npm run dev`
- **Build all workspaces:** `npm run build`
- **Typecheck all workspaces:** `npm run typecheck`
- **Validate Prisma schema:** `npm run db:validate`
- **Run API unit & PostgreSQL integration tests (requires local DB or use `scripts/run-e2e-suite.mjs`):**
  ```powershell
  node scripts/run-e2e-suite.mjs
  ```
- **Run live 11-step acceptance verification (`http://localhost:3000` -> `apps/api` -> PostgreSQL):**
  ```powershell
  node scripts/verify-live-acceptance.mjs
  ```

---

## Feature Status

- **Implemented:** See [docs/IMPLEMENTED_FEATURES.md](docs/IMPLEMENTED_FEATURES.md)
- **Known Limitations:** See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md)
