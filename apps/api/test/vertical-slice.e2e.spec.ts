import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module.js";
import { configureApiApp } from "../src/main.js";
import { PrismaService } from "../src/modules/database/prisma.service.js";

describe("Grove First Vertical Slice (PostgreSQL Integration)", () => {
  let app: INestApplication;
  let prismaService: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({ bodyParser: false });
    await configureApiApp(app);
    await app.init();

    prismaService = app.get(PrismaService);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it("serves public health check backed by PostgreSQL", async () => {
    const res = await request(app.getHttpServer()).get("/api/v1/health").expect(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.database).toBe("connected");
  });

  it("blocks unauthenticated access to protected routes", async () => {
    await request(app.getHttpServer()).get("/api/v1/me").expect(401);
    await request(app.getHttpServer()).get("/api/v1/sessions").expect(401);
    await request(app.getHttpServer()).get("/api/v1/contributions/today").expect(401);
  });

  it("executes full signup, login, start, pause, resume, duplicate retry, cross-user guard, complete, and daily contribution flow", async () => {
    const agentA = request.agent(app.getHttpServer());
    const agentB = request.agent(app.getHttpServer());

    const emailA = `grove.usera.${Date.now()}@example.com`;
    const emailB = `grove.userb.${Date.now()}@example.com`;
    const password = "GroveTestPassword123!";

    // 1. Register User A and User B
    const signUpA = await agentA
      .post("/api/auth/sign-up/email")
      .send({ name: "Alice Reader", email: emailA, password })
      .expect(200);
    expect(signUpA.body.user.email).toBe(emailA);

    await agentB
      .post("/api/auth/sign-up/email")
      .send({ name: "Bob Coder", email: emailB, password })
      .expect(200);

    // 2. Log in User A explicitly
    await agentA
      .post("/api/auth/sign-in/email")
      .send({ email: emailA, password })
      .expect(200);

    // 3. Verify authenticated profile (never trusts client userId)
    const meRes = await agentA.get("/api/v1/me").expect(200);
    expect(meRes.body.email).toBe(emailA);
    expect(meRes.body.displayName).toBe("Alice Reader");
    const userAId: string = meRes.body.userId;

    // 4. List built-in activities and pick Study
    const activitiesRes = await agentA.get("/api/v1/activities").expect(200);
    const names = (activitiesRes.body as Array<{ name: string }>).map((a) => a.name);
    expect(names).toEqual(expect.arrayContaining(["Study", "Coding", "Reading", "Work"]));
    const studyActivity = (activitiesRes.body as Array<{ id: string; name: string }>).find(
      (a) => a.name === "Study",
    )!;

    // 5. Start a Study session
    const sessionId = randomUUID();
    const deviceId = randomUUID();
    const now = Date.now();
    const t0 = new Date(now - 600_000).toISOString(); // 10 min ago
    const t1 = new Date(now - 300_000).toISOString(); // paused 5 min ago (+300s)
    const t2 = new Date(now - 120_000).toISOString(); // resumed 2 min ago (paused 180s)
    const t3 = new Date(now).toISOString(); // completed now (+120s -> total 420s)

    const startRes = await agentA
      .post("/api/v1/sessions")
      .send({
        id: sessionId,
        activityTypeId: studyActivity.id,
        timerMode: "STOPWATCH",
        targetDurationSeconds: null,
        clientTimezone: "UTC",
        device: {
          id: deviceId,
          platform: "WEB",
          deviceName: "Supertest Agent",
        },
        initialEvent: {
          id: randomUUID(),
          sequenceNumber: 1,
          clientTimestamp: t0,
        },
      })
      .expect(201);

    expect(startRes.body.id).toBe(sessionId);
    expect(startRes.body.status).toBe("ACTIVE");
    expect(startRes.body.userId).toBe(userAId);
    expect(startRes.body.events).toHaveLength(1);

    // 6. Pause session
    const pauseRes = await agentA
      .post(`/api/v1/sessions/${sessionId}/events`)
      .send({
        id: randomUUID(),
        eventType: "PAUSED",
        sequenceNumber: 2,
        clientTimestamp: t1,
      })
      .expect(200);
    expect(pauseRes.body.status).toBe("PAUSED");
    expect(pauseRes.body.events).toHaveLength(2);

    // Active session recovery check (simulating browser refresh while paused)
    const activeAfterPause = await agentA.get("/api/v1/sessions/active").expect(200);
    expect(activeAfterPause.body.session.id).toBe(sessionId);
    expect(activeAfterPause.body.session.status).toBe("PAUSED");
    expect(activeAfterPause.body.session.events).toHaveLength(2);

    // 7. Resume session + duplicate event retry idempotency
    const resumeEventId = randomUUID();
    const resumeRes = await agentA
      .post(`/api/v1/sessions/${sessionId}/events`)
      .send({
        id: resumeEventId,
        eventType: "RESUMED",
        sequenceNumber: 3,
        clientTimestamp: t2,
      })
      .expect(200);
    expect(resumeRes.body.status).toBe("ACTIVE");
    expect(resumeRes.body.events).toHaveLength(3);

    // Duplicate retry with identical UUID & sequenceNumber
    const duplicateRes = await agentA
      .post(`/api/v1/sessions/${sessionId}/events`)
      .send({
        id: resumeEventId,
        eventType: "RESUMED",
        sequenceNumber: 3,
        clientTimestamp: t2,
      })
      .expect(200);
    expect(duplicateRes.body.events).toHaveLength(3);

    // 8. Cross-user session access check (User B cannot view or mutate User A's session)
    await agentB.get(`/api/v1/sessions/${sessionId}`).expect(403);
    await agentB
      .post(`/api/v1/sessions/${sessionId}/events`)
      .send({
        id: randomUUID(),
        eventType: "PAUSED",
        sequenceNumber: 4,
        clientTimestamp: t3,
      })
      .expect(403);

    // 9. Complete session
    const completeRes = await agentA
      .post(`/api/v1/sessions/${sessionId}/events`)
      .send({
        id: randomUUID(),
        eventType: "COMPLETED",
        sequenceNumber: 4,
        clientTimestamp: t3,
      })
      .expect(200);

    expect(completeRes.body.status).toBe("COMPLETED");
    expect(completeRes.body.totalFocusedSeconds).toBe(420);
    expect(completeRes.body.events).toHaveLength(4);
    expect(completeRes.body.dailySplits.length).toBeGreaterThanOrEqual(1);

    // Verify no active session remains after completion
    const activeAfterComplete = await agentA.get("/api/v1/sessions/active").expect(200);
    expect(activeAfterComplete.body.session).toBeNull();

    // 10. Session appears in history & daily contribution reflects 420s
    const historyRes = await agentA.get("/api/v1/sessions").expect(200);
    const found = (historyRes.body as Array<{ id: string; totalFocusedSeconds: number }>).find(
      (s) => s.id === sessionId,
    );
    expect(found).toBeDefined();
    expect(found?.totalFocusedSeconds).toBe(420);

    const todayRes = await agentA.get("/api/v1/contributions/today").expect(200);
    expect(todayRes.body.totalFocusedSeconds).toBe(420);
    expect(todayRes.body.sessionsCount).toBe(1);

    // Direct PostgreSQL persistence assertion
    const dbSplits = await prismaService.client.sessionDailySplit.findMany({
      where: { sessionId },
    });
    expect(dbSplits.reduce((sum, s) => sum + s.activeSeconds, 0)).toBe(420);
    expect(dbSplits.every((s) => s.userId === userAId)).toBe(true);
  });

  it("handles midnight-crossing proportional splits across two DailyContribution dates atomically", async () => {
    const agent = request.agent(app.getHttpServer());
    const email = `grove.midnight.${Date.now()}@example.com`;
    await agent
      .post("/api/auth/sign-up/email")
      .send({ name: "Midnight Owl", email, password: "GroveTestPassword123!" })
      .expect(200);

    const activitiesRes = await agent.get("/api/v1/activities").expect(200);
    const coding = (activitiesRes.body as Array<{ id: string; name: string }>).find(
      (a) => a.name === "Coding",
    )!;

    // Yesterday 23:55 UTC to Today 00:10 UTC (300s yesterday + 600s today = 900s)
    const now = new Date();
    const todayMidnightMs = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      0,
      0,
      0,
    );
    const startIso = new Date(todayMidnightMs - 5 * 60 * 1000).toISOString();
    const endIso = new Date(todayMidnightMs + 10 * 60 * 1000).toISOString();

    const sessionId = randomUUID();
    await agent
      .post("/api/v1/sessions")
      .send({
        id: sessionId,
        activityTypeId: coding.id,
        timerMode: "COUNTDOWN",
        targetDurationSeconds: 900,
        clientTimezone: "UTC",
        device: {
          id: randomUUID(),
          platform: "WEB",
        },
        initialEvent: {
          id: randomUUID(),
          sequenceNumber: 1,
          clientTimestamp: startIso,
        },
      })
      .expect(201);

    const completeRes = await agent
      .post(`/api/v1/sessions/${sessionId}/events`)
      .send({
        id: randomUUID(),
        eventType: "COMPLETED",
        sequenceNumber: 2,
        clientTimestamp: endIso,
      })
      .expect(200);

    expect(completeRes.body.totalFocusedSeconds).toBe(900);
    expect(completeRes.body.dailySplits).toHaveLength(2);
    expect(completeRes.body.dailySplits[0].activeSeconds).toBe(300);
    expect(completeRes.body.dailySplits[1].activeSeconds).toBe(600);

    const todayContrib = await agent.get("/api/v1/contributions/today").expect(200);
    expect(todayContrib.body.totalFocusedSeconds).toBe(600);
    expect(todayContrib.body.sessionsCount).toBe(1);
  });
});
