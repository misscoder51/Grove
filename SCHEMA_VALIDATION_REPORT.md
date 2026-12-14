# Grove — Prisma Schema Validation Report

**Date:** December 2026  
**Prisma Schema:** [schema.prisma](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/schema.prisma)  
**Prisma Config:** [prisma.config.ts](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/prisma.config.ts)  
**Package Manifest:** [package.json](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/package.json)

---

## 1. Pinned Package & Environment Versions

| Component | Version | Notes |
|---|---|---|
| Node.js | `v24.19.0` | Verified via `node -v` |
| npm | `11.17.0` | Verified via `npm -v` (`pnpm` not installed on machine) |
| `prisma` | `7.10.1` | Pinned exact in `package.json`; Prisma 8 not used |
| `@prisma/client` | `7.10.1` | Pinned exact in `package.json` |
| `@better-auth/prisma-adapter` | `1.7.29` | Pinned exact; peerDependencies accept `prisma: ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
| `dotenv` | `18.0.10` | Pinned exact for `prisma.config.ts` |
| Schema Engine / PSL | `8.1.0-1` / `schema-engine-windows.exe` (`d1b3f377ca835d73fd50954a5e22128b9ebdd6b8`) | Reported by `prisma --version` |
| Preview Features | `partialIndexes` | Enabled in `generator client` (available since Prisma 7.4.0) |

---

## 2. Commands Executed & Observed Results

### Command 1: Dependency Installation
```powershell
npm install
```
- **Exit Code:** `0`
- **Result:** Installed 151 packages cleanly (`prisma@7.10.1`, `@prisma/client@7.10.1`, `@better-auth/prisma-adapter@1.7.29`, `dotenv@18.0.10`).
- **Warning Observed:** `npm warn allow-scripts 2 packages have install scripts not yet covered by allowScripts` (`prisma@7.10.1`, `@prisma/engines@7.10.1`), though `schema-engine-windows.exe` resolved and executed cleanly in subsequent commands.

### Command 2: Version & Engine Verification
```powershell
.\node_modules\.bin\prisma --version
```
- **Exit Code:** `0`
- **Observed Output:**
  - Loaded config from `prisma.config.ts` and schema from `schema.prisma`
  - `prisma : 7.10.1`, `@prisma/client : 7.10.1`
  - `Query Compiler : enabled`
  - `Preview Features : partialIndexes`

### Command 3: Schema Formatting
```powershell
.\node_modules\.bin\prisma format
```
- **Exit Code:** `0`
- **Observed Output:** `Formatted schema.prisma in 68ms` (after final edit to `Room_active_group_idx`; `51ms` on prior pass).

### Command 4: Schema Validation
```powershell
.\node_modules\.bin\prisma validate
```
- **Exit Code:** `0`
- **Observed Output:**
  ```text
  Loaded Prisma config from prisma.config.ts.
  Prisma schema loaded from schema.prisma.
  The schema at schema.prisma is valid
  ```

### Command 5: Offline DDL Verification (`migrate diff`)
```powershell
.\node_modules\.bin\prisma migrate diff --from-empty --to-schema schema.prisma --script
```
- **Exit Code:** `0`
- **Verified DDL Highlights:**
  - All timestamp columns emitted as `TIMESTAMPTZ(6)` (`quietHoursStart`/`quietHoursEnd` as `TIME(6)`, calendar dates as `DATE`).
  - `FocusSession_deviceId_fkey`: `FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE` (`deviceId` is `UUID NOT NULL`).
  - `SessionDailySplit_sessionId_userId_fkey`: `FOREIGN KEY ("sessionId", "userId") REFERENCES "FocusSession"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE`.
  - Native partial indexes emitted cleanly:
    - `CREATE UNIQUE INDEX "Device_userId_pushToken_key" ON "Device"("userId", "pushToken") WHERE ("pushToken" IS NOT NULL);`
    - `CREATE UNIQUE INDEX "ActivityType_userId_name_key" ON "ActivityType"("userId", "name") WHERE ("userId" IS NOT NULL);`
    - `CREATE UNIQUE INDEX "ActivityType_builtin_name_key" ON "ActivityType"("name") WHERE ("userId" IS NULL);`
    - `CREATE UNIQUE INDEX "Room_active_group_idx" ON "Room"("groupId") WHERE ("closedAt" IS NULL AND "groupId" IS NOT NULL);`
    - `CREATE INDEX "RoomParticipation_active_room_idx" ON "RoomParticipation"("roomId") WHERE ("leftAt" IS NULL);`

---

## 3. Errors Encountered & Fixed During Validation

- **Zero syntax or validation errors** occurred on `prisma format` or `prisma validate` after migrating to Prisma `7.10.1` (`prisma.config.ts`, `prisma-client` generator, `partialIndexes`, composite FK, and `@db.Timestamptz(6)`).
- **Refinement Applied & Re-validated:** Updated `Room_active_group_idx` partial unique predicate from `where: { closedAt: null }` to `where: { closedAt: null, groupId: { not: null } }` so `ONE_TO_ONE` rooms (`groupId IS NULL`) are excluded from the index; re-ran `prisma format`, `prisma validate`, and `prisma migrate diff` afterward (`exit code 0`).

---

## 4. Unresolved Issues & Non-Executed Checks

1. **No Live PostgreSQL Migration Execution (`prisma migrate deploy` / `prisma migrate dev`):** No PostgreSQL / Neon database instance is running or configured in `.env` in this workspace yet. Therefore, live SQL execution of the schema and the raw SQL `CHECK` constraints in [PRISMA_SCHEMA_NOTES.md](file:///c:/Users/EIE/OneDrive/Desktop/accountability%20tracker/PRISMA_SCHEMA_NOTES.md) was not executed against PostgreSQL.
2. **No `prisma generate` Execution Needed Yet:** `prisma generate` was not run because no backend/API package exists yet (`node_modules` and `package.json` were installed solely to pin Prisma 7 and validate `schema.prisma`).
3. **`npm` Install Script Warning (`allow-scripts`):** `npm 11.17.0` logged a notice for `prisma@7.10.1` and `@prisma/engines@7.10.1` install scripts, though the Windows schema engine binary was present and executed cleanly.
