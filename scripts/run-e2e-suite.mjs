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
console.log(`Started local PostgreSQL server at ${dbUrl}`);

function runCmd(command, args, cwd, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: "inherit",
      shell: true,
      env: {
        ...process.env,
        DATABASE_URL: dbUrl,
        DIRECT_DATABASE_URL: dbUrl,
        ...extraEnv,
      },
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(" ")} exited with code ${code}`));
    });
  });
}

try {
  await runCmd(
    "npx",
    ["prisma", "migrate", "deploy"],
    path.join(rootDir, "packages", "database"),
  );

  await runCmd(
    "node",
    [
      "--experimental-vm-modules",
      "../../node_modules/jest/bin/jest.js",
      "--runInBand",
    ],
    path.join(rootDir, "apps", "api"),
    {
      NODE_ENV: "test",
      BETTER_AUTH_SECRET: "grove-local-development-secret-key-min-32-chars",
      BETTER_AUTH_URL: "http://localhost:3001",
      WEB_ORIGIN: "http://localhost:3000",
    },
  );
} finally {
  await server.close();
}
