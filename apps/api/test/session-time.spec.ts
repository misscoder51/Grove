import {
  computeDailySplits,
  reconstructSessionTimeline,
} from "@grove/shared";

describe("Session timeline & daily split math", () => {
  it("excludes paused intervals and computes active duration accurately", () => {
    const t0 = Date.parse("2026-12-15T10:00:00.000Z");
    const t1 = Date.parse("2026-12-15T10:15:00.000Z"); // +900s
    const t2 = Date.parse("2026-12-15T10:20:00.000Z"); // paused 300s
    const t3 = Date.parse("2026-12-15T10:30:00.000Z"); // +600s

    const result = reconstructSessionTimeline([
      { id: "e1", eventType: "STARTED", sequenceNumber: 1, clientTimestamp: new Date(t0) },
      { id: "e2", eventType: "PAUSED", sequenceNumber: 2, clientTimestamp: new Date(t1) },
      { id: "e3", eventType: "RESUMED", sequenceNumber: 3, clientTimestamp: new Date(t2) },
      { id: "e4", eventType: "COMPLETED", sequenceNumber: 4, clientTimestamp: new Date(t3) },
    ]);

    expect(result.quarantined).toBe(false);
    expect(result.derivedStatus).toBe("COMPLETED");
    expect(result.totalFocusedSeconds).toBe(1500);
    expect(result.completedIntervals).toHaveLength(2);
  });

  it("quarantines sessions with backward clock jumps without losing timeline evaluation", () => {
    const result = reconstructSessionTimeline([
      {
        id: "e1",
        eventType: "STARTED",
        sequenceNumber: 1,
        clientTimestamp: "2026-12-15T10:00:00.000Z",
      },
      {
        id: "e2",
        eventType: "PAUSED",
        sequenceNumber: 2,
        clientTimestamp: "2026-12-15T09:45:00.000Z",
      },
    ]);

    expect(result.quarantined).toBe(true);
    expect(result.quarantineReason).toBe("BACKWARD_CLOCK_SKEW");
    expect(result.totalFocusedSeconds).toBe(0);
  });

  it("clamps superseded intervals against server supersededAt boundary", () => {
    const result = reconstructSessionTimeline(
      [
        {
          id: "e1",
          eventType: "STARTED",
          sequenceNumber: 1,
          clientTimestamp: "2026-12-15T10:00:00.000Z",
        },
        {
          id: "e2",
          eventType: "COMPLETED",
          sequenceNumber: 2,
          clientTimestamp: "2026-12-15T11:30:00.000Z",
        },
      ],
      { supersededAt: "2026-12-15T11:00:00.000Z" },
    );

    expect(result.quarantined).toBe(false);
    expect(result.totalFocusedSeconds).toBe(3600);
  });

  it("splits midnight-crossing sessions proportionally in clientTimezone", () => {
    // 23:50 to 00:20 America/New_York (EST = UTC-5 in Dec -> 04:50Z to 05:20Z)
    const startMs = Date.parse("2026-12-15T04:50:00.000Z"); // 23:50 Dec 14 EST
    const endMs = Date.parse("2026-12-15T05:20:00.000Z"); // 00:20 Dec 15 EST

    const splits = computeDailySplits(
      [{ startMs, endMs }],
      "America/New_York",
    );

    expect(splits).toEqual([
      { date: "2026-12-14", activeSeconds: 600 },
      { date: "2026-12-15", activeSeconds: 1200 },
    ]);
  });
});
