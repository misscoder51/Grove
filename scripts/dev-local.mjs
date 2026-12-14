import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const localDataRoot = path.join(rootDir, ".local-pg", "appdata");
fs.mkdirSync(localDataRoot, { recursive: true });

process.env.LOCALAPPDATA = localDataRoot;
process.env.XDG_DATA_HOME = localDataRoot;

const { startPrismaDevServer } = await import("@prisma/dev");

const server = await startPrismaDevServer({
  name: "grove-local-test",
  persistenceMode: "stateful",
  databasePort: 51214,
  shadowDatabasePort: 51215,
  port: 51213,
  streamsPort: 51216,
});

const dbUrl = server.database.connectionString;
console.log(`PostgreSQL ready at ${dbUrl}`);

const env = {
  ...process.env,
  NODE_ENV: "development",
  PORT: "3001",
  DATABASE_URL: dbUrl,
  DIRECT_DATABASE_URL: dbUrl,
  BETTER_AUTH_SECRET:
    process.env.BETTER_AUTH_SECRET ?? "grove-local-development-secret-key-min-32-chars",
  BETTER_AUTH_URL: "http://localhost:3001",
  WEB_ORIGIN: "http://localhost:3000",
  NEXT_PUBLIC_WEB_URL: "http://localhost:3000",
  NEXT_PUBLIC_API_URL: "http://localhost:3001",
  API_INTERNAL_URL: "http://localhost:3001",
};

const migrate = spawn("npx prisma migrate deploy", {
  cwd: path.join(rootDir, "packages", "database"),
  stdio: "inherit",
  shell: true,
  env,
});

await new Promise((resolve, reject) => {
  migrate.on("exit", (code) =>
    code === 0 ? resolve() : reject(new Error(`migrate deploy failed: ${code}`)),
  );
});

const apiProc = spawn("npm --workspace=@grove/api run dev", {
  cwd: rootDir,
  stdio: "inherit",
  shell: true,
  env,
});

const webProc = spawn("npm --workspace=@grove/web run dev", {
  cwd: rootDir,
  stdio: "inherit",
  shell: true,
  env,
});

console.log("Grove Web: http://localhost:3000");
console.log("Grove API: http://localhost:3001/api/v1/health");

const shutdown = async () => {
  apiProc.kill();
  webProc.kill();
  await server.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
