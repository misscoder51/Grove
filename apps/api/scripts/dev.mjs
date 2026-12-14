import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(__dirname, "..");
const tscBin = path.resolve(apiRoot, "../../node_modules/typescript/bin/tsc");

// Initial compile ensures dist/main.js exists with emitDecoratorMetadata before watching
const initialBuild = spawnSync(process.execPath, [tscBin, "-p", "tsconfig.json"], {
  cwd: apiRoot,
  stdio: "inherit",
});

if (initialBuild.status !== 0) {
  process.exit(initialBuild.status ?? 1);
}

const tscWatch = spawn(
  process.execPath,
  [tscBin, "--watch", "--preserveWatchOutput", "-p", "tsconfig.json"],
  {
    cwd: apiRoot,
    stdio: "inherit",
  },
);

const nodeWatch = spawn(process.execPath, ["--watch", "dist/main.js"], {
  cwd: apiRoot,
  stdio: "inherit",
  env: process.env,
});

const shutdown = (signal = "SIGTERM") => {
  if (!tscWatch.killed) tscWatch.kill(signal);
  if (!nodeWatch.killed) nodeWatch.kill(signal);
};

tscWatch.on("exit", (code) => {
  if (code !== null && code !== 0) {
    shutdown("SIGTERM");
    process.exit(code);
  }
});

nodeWatch.on("exit", (code) => {
  shutdown("SIGTERM");
  process.exit(code ?? 0);
});

process.on("SIGINT", () => {
  shutdown("SIGINT");
  process.exit(0);
});

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
  process.exit(0);
});
