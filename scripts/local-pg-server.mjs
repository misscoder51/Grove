import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const localDataRoot = path.join(rootDir, ".local-pg", "appdata");
fs.mkdirSync(localDataRoot, { recursive: true });

// Keep Prisma Dev local storage isolated inside the workspace rather than OS AppData.
process.env.LOCALAPPDATA = localDataRoot;
process.env.XDG_DATA_HOME = localDataRoot;

const { startPrismaDevServer } = await import("@prisma/dev");

const databasePort = Number(process.env.LOCAL_PG_PORT ?? 51214);
const shadowDatabasePort = Number(process.env.LOCAL_PG_SHADOW_PORT ?? 51215);
const port = Number(process.env.LOCAL_PG_HTTP_PORT ?? 51213);
const streamsPort = Number(process.env.LOCAL_PG_STREAMS_PORT ?? 51216);

const server = await startPrismaDevServer({
  name: "grove-local",
  persistenceMode: "stateful",
  databasePort,
  shadowDatabasePort,
  port,
  streamsPort,
});

const url = server.database.connectionString;
console.log(`GROVE_LOCAL_PG_READY=${url}`);
console.log(`GROVE_LOCAL_PG_SHADOW=${server.shadowDatabase.connectionString}`);

const shutdown = async () => {
  await server.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
