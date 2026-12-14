import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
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

const pgServer = await startPrismaDevServer({
  name: "grove-local-test",
  persistenceMode: "stateful",
  databasePort: 51214,
  shadowDatabasePort: 51215,
  port: 51213,
  streamsPort: 51216,
});

const dbUrl = pgServer.database.connectionString;
const env = {
  ...process.env,
  NODE_ENV: "development",
  PORT: "3001",
  DATABASE_URL: dbUrl,
  DIRECT_DATABASE_URL: dbUrl,
  BETTER_AUTH_SECRET: "grove-local-development-secret-key-min-32-chars",
  BETTER_AUTH_URL: "http://localhost:3001",
  WEB_ORIGIN: "http://localhost:3000",
  NEXT_PUBLIC_WEB_URL: "http://localhost:3000",
  NEXT_PUBLIC_API_URL: "http://localhost:3001",
  API_INTERNAL_URL: "http://localhost:3001",
};

const apiProc = spawn("node", ["apps/api/dist/main.js"], {
  cwd: rootDir,
  stdio: ["ignore", "pipe", "pipe"],
  env,
});

const webProc = spawn(
  "node",
  [path.join(rootDir, "node_modules/next/dist/bin/next"), "start", "-p", "3000"],
  {
    cwd: path.join(rootDir, "apps", "web"),
    stdio: ["ignore", "pipe", "pipe"],
    env,
  },
);

webProc.stderr.on("data", (d) => process.stderr.write(`[web] ${d}`));
apiProc.stderr.on("data", (d) => process.stderr.write(`[api] ${d}`));

async function waitForHttp(url, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CookieJarFetch {
  cookies = new Map();

  async request(url, init = {}) {
    const cookieHeader = Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");

    const res = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
        ...(init.headers ?? {}),
      },
    });

    const setCookies = res.headers.getSetCookie?.() ?? [];
    for (const sc of setCookies) {
      const pair = sc.split(";")[0];
      if (!pair) continue;
      const eq = pair.indexOf("=");
      if (eq > 0) {
        const name = pair.slice(0, eq).trim();
        const val = pair.slice(eq + 1).trim();
        this.cookies.set(name, val);
      }
    }
    return res;
  }
}

try {
  // Wait for NestJS API & Next.js Web to boot
  const healthRes = await waitForHttp("http://localhost:3001/api/v1/health");
  const healthJson = await healthRes.json();
  assert.equal(healthJson.status, "ok");
  assert.equal(healthJson.database, "connected");
  await waitForHttp("http://localhost:3000/login");

  const jar = new CookieJarFetch();
  const uniqueEmail = `acceptance.${Date.now()}@example.com`;
  const password = "GroveAcceptance123!";

  // Step 1: Open Grove web routes
  const signupPage = await jar.request("http://localhost:3000/signup", { headers: {} });
  assert.equal(signupPage.status, 200);
  const signupHtml = await signupPage.text();
  assert.ok(signupHtml.includes("grove"));
  console.log("STEP 1 PASS: Opened Grove (/signup, /login ready at http://localhost:3000)");

  // Step 2: Register a new user via Next.js -> NestJS -> Better Auth -> PostgreSQL
  const regRes = await jar.request("http://localhost:3000/api/auth/sign-up/email", {
    method: "POST",
    body: JSON.stringify({
      name: "Acceptance Learner",
      email: uniqueEmail,
      password,
    }),
  });
  if (regRes.status !== 200) {
    console.error("STEP 2 ERROR BODY:", await regRes.text());
  }
  assert.equal(regRes.status, 200);
  console.log("STEP 2 PASS: Registered new user in PostgreSQL via Better Auth");

  // Step 3: Log in via Next.js proxy
  const loginRes = await jar.request("http://localhost:3000/api/auth/sign-in/email", {
    method: "POST",
    body: JSON.stringify({ email: uniqueEmail, password }),
  });
  assert.equal(loginRes.status, 200);
  assert.ok(jar.cookies.size >= 1, "Expected httpOnly session cookie");
  console.log("STEP 3 PASS: Logged in and received Better Auth session cookie");

  // Step 4: Open dashboard (SSR HTML + authenticated API calls)
  const homePage = await jar.request("http://localhost:3000/");
  assert.equal(homePage.status, 200);
  const meRes = await jar.request("http://localhost:3000/api/v1/me");
  assert.equal(meRes.status, 200);
  const me = await meRes.json();
  assert.equal(me.email, uniqueEmail);
  const activitiesRes = await jar.request("http://localhost:3000/api/v1/activities");
  assert.equal(activitiesRes.status, 200);
  const activities = await activitiesRes.json();
  const study = activities.find((a) => a.name === "Study");
  assert.ok(study, "Study built-in activity must exist");
  console.log("STEP 4 PASS: Dashboard loaded profile and built-in activities");

  // Step 5: Start a Study session
  const sessionId = randomUUID();
  const deviceId = randomUUID();
  const now = Date.now();
  const tStart = new Date(now - 180_000).toISOString();
  const tPause = new Date(now - 90_000).toISOString();
  const tResume = new Date(now - 45_000).toISOString();
  const tComplete = new Date(now).toISOString();

  const startRes = await jar.request("http://localhost:3000/api/v1/sessions", {
    method: "POST",
    body: JSON.stringify({
      id: sessionId,
      activityTypeId: study.id,
      timerMode: "STOPWATCH",
      targetDurationSeconds: null,
      clientTimezone: "UTC",
      device: { id: deviceId, platform: "WEB", deviceName: "Acceptance Browser" },
      initialEvent: { id: randomUUID(), sequenceNumber: 1, clientTimestamp: tStart },
    }),
  });
  assert.equal(startRes.status, 201);
  console.log("STEP 5 PASS: Started Study session in PostgreSQL");

  // Step 6: Pause
  const pauseRes = await jar.request(
    `http://localhost:3000/api/v1/sessions/${sessionId}/events`,
    {
      method: "POST",
      body: JSON.stringify({
        id: randomUUID(),
        eventType: "PAUSED",
        sequenceNumber: 2,
        clientTimestamp: tPause,
      }),
    },
  );
  assert.equal(pauseRes.status, 200);
  assert.equal((await pauseRes.json()).status, "PAUSED");
  console.log("STEP 6 PASS: Paused Study session");

  // Step 7: Resume
  const resumeRes = await jar.request(
    `http://localhost:3000/api/v1/sessions/${sessionId}/events`,
    {
      method: "POST",
      body: JSON.stringify({
        id: randomUUID(),
        eventType: "RESUMED",
        sequenceNumber: 3,
        clientTimestamp: tResume,
      }),
    },
  );
  assert.equal(resumeRes.status, 200);
  assert.equal((await resumeRes.json()).status, "ACTIVE");
  console.log("STEP 7 PASS: Resumed Study session");

  // Step 8: Complete
  const completeRes = await jar.request(
    `http://localhost:3000/api/v1/sessions/${sessionId}/events`,
    {
      method: "POST",
      body: JSON.stringify({
        id: randomUUID(),
        eventType: "COMPLETED",
        sequenceNumber: 4,
        clientTimestamp: tComplete,
      }),
    },
  );
  assert.equal(completeRes.status, 200);
  const completed = await completeRes.json();
  assert.equal(completed.status, "COMPLETED");
  assert.equal(completed.totalFocusedSeconds, 135); // 90s + 45s
  console.log("STEP 8 PASS: Completed Study session (135s focused)");

  // Step 9: Refresh browser (reload /session and /history pages + re-query persisted state)
  const sessionPage = await jar.request("http://localhost:3000/session");
  assert.equal(sessionPage.status, 200);
  const activeRes = await jar.request("http://localhost:3000/api/v1/sessions/active");
  assert.equal(activeRes.status, 200);
  assert.equal((await activeRes.json()).session, null);
  console.log("STEP 9 PASS: Browser refresh verified against PostgreSQL");

  // Step 10: See completed session in history
  const historyPage = await jar.request("http://localhost:3000/history");
  assert.equal(historyPage.status, 200);
  const listRes = await jar.request("http://localhost:3000/api/v1/sessions");
  assert.equal(listRes.status, 200);
  const sessions = await listRes.json();
  assert.ok(sessions.some((s) => s.id === sessionId && s.status === "COMPLETED"));
  console.log("STEP 10 PASS: Completed session visible in /history");

  // Step 11: See updated daily focused time
  const todayRes = await jar.request("http://localhost:3000/api/v1/contributions/today");
  assert.equal(todayRes.status, 200);
  const today = await todayRes.json();
  assert.equal(today.totalFocusedSeconds, 135);
  assert.equal(today.sessionsCount, 1);
  console.log("STEP 11 PASS: Daily focused time updated in DailyContribution (135s, 1 session)");
} finally {
  apiProc.kill();
  webProc.kill();
  await pgServer.close();
}
