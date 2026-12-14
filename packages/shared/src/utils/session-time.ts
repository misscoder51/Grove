import {
  FORWARD_CLOCK_SKEW_TOLERANCE_MS,
  MAX_SESSION_FOCUSED_SECONDS,
  type SessionEventTypeValue,
} from "../constants/grove.js";

export interface TimelineEventInput {
  id: string;
  eventType: SessionEventTypeValue;
  sequenceNumber: number;
  clientTimestamp: Date | string;
  createdAt?: Date | string;
}

export interface ActiveInterval {
  startMs: number;
  endMs: number;
}

export interface TimelineReconstructionResult {
  quarantined: boolean;
  quarantineReason?:
    | "NON_CONTIGUOUS_SEQUENCE"
    | "INVALID_STATE_TRANSITION"
    | "BACKWARD_CLOCK_SKEW"
    | "FORWARD_CLOCK_SKEW"
    | "EXCESSIVE_DURATION";
  derivedStatus: "ACTIVE" | "PAUSED" | "COMPLETED" | "CANCELLED" | "ABANDONED" | "QUARANTINED";
  isRunningNow: boolean;
  activeIntervalStartedAtMs: number | null;
  accumulatedSecondsBeforeCurrentRun: number;
  totalFocusedSeconds: number;
  completedIntervals: ActiveInterval[];
}

type State = "IDLE" | "RUNNING" | "PAUSED" | "BREAK" | "ENDED";

function toMs(value: Date | string): number {
  return value instanceof Date ? value.getTime() : Date.parse(value);
}

/**
 * Reconstructs session status, active intervals, and elapsed focus duration strictly
 * from persisted SessionEvent records without relying on a server-side tick counter.
 */
export function reconstructSessionTimeline(
  rawEvents: readonly TimelineEventInput[],
  options?: {
    supersededAt?: Date | string | null;
    nowMs?: number;
    enforceForwardSkewCheck?: boolean;
  },
): TimelineReconstructionResult {
  const events = [...rawEvents].sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  const supersededAtMs = options?.supersededAt ? toMs(options.supersededAt) : null;

  if (events.length === 0) {
    return {
      quarantined: true,
      quarantineReason: "NON_CONTIGUOUS_SEQUENCE",
      derivedStatus: "QUARANTINED",
      isRunningNow: false,
      activeIntervalStartedAtMs: null,
      accumulatedSecondsBeforeCurrentRun: 0,
      totalFocusedSeconds: 0,
      completedIntervals: [],
    };
  }

  let state: State = "IDLE";
  let prevTimestampMs = -Infinity;
  let openStartMs: number | null = null;
  const completedIntervals: ActiveInterval[] = [];
  let terminalStatus: "COMPLETED" | "CANCELLED" | "ABANDONED" | null = null;

  for (let i = 0; i < events.length; i++) {
    const ev = events[i]!;
    if (ev.sequenceNumber !== i + 1) {
      return quarantine("NON_CONTIGUOUS_SEQUENCE");
    }

    const tsMs = toMs(ev.clientTimestamp);
    if (!Number.isFinite(tsMs)) {
      return quarantine("BACKWARD_CLOCK_SKEW");
    }

    if (tsMs < prevTimestampMs) {
      return quarantine("BACKWARD_CLOCK_SKEW");
    }

    if (options?.enforceForwardSkewCheck && ev.createdAt !== undefined) {
      const receiptMs = toMs(ev.createdAt);
      if (tsMs - receiptMs > FORWARD_CLOCK_SKEW_TOLERANCE_MS) {
        return quarantine("FORWARD_CLOCK_SKEW");
      }
    }

    prevTimestampMs = tsMs;

    switch (ev.eventType) {
      case "STARTED":
        if (state !== "IDLE") return quarantine("INVALID_STATE_TRANSITION");
        state = "RUNNING";
        openStartMs = tsMs;
        break;
      case "PAUSED":
        if (state !== "RUNNING") return quarantine("INVALID_STATE_TRANSITION");
        state = "PAUSED";
        pushInterval(openStartMs, tsMs);
        openStartMs = null;
        break;
      case "RESUMED":
        if (state !== "PAUSED") return quarantine("INVALID_STATE_TRANSITION");
        state = "RUNNING";
        openStartMs = tsMs;
        break;
      case "BREAK_STARTED":
        if (state !== "RUNNING") return quarantine("INVALID_STATE_TRANSITION");
        state = "BREAK";
        pushInterval(openStartMs, tsMs);
        openStartMs = null;
        break;
      case "BREAK_ENDED":
        if (state !== "BREAK") return quarantine("INVALID_STATE_TRANSITION");
        state = "RUNNING";
        openStartMs = tsMs;
        break;
      case "COMPLETED":
        if (state !== "RUNNING" && state !== "PAUSED" && state !== "BREAK") {
          return quarantine("INVALID_STATE_TRANSITION");
        }
        if (state === "RUNNING") {
          pushInterval(openStartMs, tsMs);
        }
        openStartMs = null;
        state = "ENDED";
        terminalStatus = "COMPLETED";
        break;
      case "CANCELLED":
        if (state === "IDLE" || state === "ENDED") {
          return quarantine("INVALID_STATE_TRANSITION");
        }
        openStartMs = null;
        state = "ENDED";
        terminalStatus = "CANCELLED";
        break;
      case "ABANDONED":
        if (state === "IDLE" || state === "ENDED") {
          return quarantine("INVALID_STATE_TRANSITION");
        }
        if (state === "RUNNING") {
          pushInterval(openStartMs, tsMs);
        }
        openStartMs = null;
        state = "ENDED";
        terminalStatus = "ABANDONED";
        break;
    }
  }

  function pushInterval(startMs: number | null, rawEndMs: number) {
    if (startMs === null) return;
    const effectiveEndMs =
      supersededAtMs !== null ? Math.min(rawEndMs, supersededAtMs) : rawEndMs;
    if (effectiveEndMs > startMs) {
      completedIntervals.push({ startMs, endMs: effectiveEndMs });
    }
  }

  let completedSeconds = 0;
  for (const iv of completedIntervals) {
    completedSeconds += Math.floor((iv.endMs - iv.startMs) / 1000);
  }

  if (completedSeconds > MAX_SESSION_FOCUSED_SECONDS) {
    return quarantine("EXCESSIVE_DURATION");
  }

  const nowMs = options?.nowMs ?? Date.now();
  let totalFocusedSeconds = completedSeconds;
  if (state === "RUNNING" && openStartMs !== null) {
    const runningEndMs = supersededAtMs !== null ? Math.min(nowMs, supersededAtMs) : nowMs;
    if (runningEndMs > openStartMs) {
      totalFocusedSeconds += Math.floor((runningEndMs - openStartMs) / 1000);
    }
  }

  const derivedStatus =
    terminalStatus ?? (state === "RUNNING" ? "ACTIVE" : "PAUSED");

  return {
    quarantined: false,
    derivedStatus,
    isRunningNow: state === "RUNNING",
    activeIntervalStartedAtMs: state === "RUNNING" ? openStartMs : null,
    accumulatedSecondsBeforeCurrentRun: completedSeconds,
    totalFocusedSeconds,
    completedIntervals,
  };
}

function quarantine(
  quarantineReason: NonNullable<TimelineReconstructionResult["quarantineReason"]>,
): TimelineReconstructionResult {
  return {
    quarantined: true,
    quarantineReason,
    derivedStatus: "QUARANTINED",
    isRunningNow: false,
    activeIntervalStartedAtMs: null,
    accumulatedSecondsBeforeCurrentRun: 0,
    totalFocusedSeconds: 0,
    completedIntervals: [],
  };
}

/**
 * Formats an instant as YYYY-MM-DD in the supplied IANA timezone.
 */
export function formatLocalDateKey(ms: number, timeZone: string): string {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : "UTC";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(ms));

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Finds the exact UTC timestamp (ms) where the local date changes after `ms`,
 * handling arbitrary IANA offsets and DST transitions via binary search.
 */
function findNextLocalMidnightMs(ms: number, timeZone: string): number {
  const currentDate = formatLocalDateKey(ms, timeZone);
  let low = ms;
  let high = ms + 26 * 60 * 60 * 1000;

  while (formatLocalDateKey(high, timeZone) === currentDate) {
    high += 24 * 60 * 60 * 1000;
  }

  // Binary search down to 1-millisecond resolution for exact midnight boundary
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (formatLocalDateKey(mid, timeZone) === currentDate) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return high;
}

/**
 * Splits active intervals proportionally across local calendar dates (YYYY-MM-DD)
 * in the session's clientTimezone, supporting midnight crossovers and DST shifts.
 */
export function computeDailySplits(
  intervals: readonly ActiveInterval[],
  clientTimezone: string,
): Array<{ date: string; activeSeconds: number }> {
  const safeTz = isValidTimeZone(clientTimezone) ? clientTimezone : "UTC";
  const totalsByDate = new Map<string, number>();

  for (const iv of intervals) {
    let cursorMs = iv.startMs;
    const endMs = iv.endMs;
    if (endMs <= cursorMs) continue;

    while (cursorMs < endMs) {
      const dateKey = formatLocalDateKey(cursorMs, safeTz);
      const nextMidnightMs = findNextLocalMidnightMs(cursorMs, safeTz);
      const sliceEndMs = Math.min(endMs, nextMidnightMs);
      const sliceSeconds = Math.max(0, Math.round((sliceEndMs - cursorMs) / 1000));

      if (sliceSeconds > 0) {
        totalsByDate.set(dateKey, (totalsByDate.get(dateKey) ?? 0) + sliceSeconds);
      }

      cursorMs = sliceEndMs;
      if (sliceEndMs === nextMidnightMs && cursorMs < endMs && formatLocalDateKey(cursorMs, safeTz) === dateKey) {
        cursorMs += 1000;
      }
    }
  }

  return Array.from(totalsByDate.entries())
    .filter(([, seconds]) => seconds > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, activeSeconds]) => ({ date, activeSeconds }));
}

export function formatDurationClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, "0")).join(":");
}

export function formatHumanDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  if (minutes > 0) {
    return `${minutes}m`;
  }
  return `${seconds}s`;
}
