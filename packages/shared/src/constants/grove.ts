export const BUILTIN_ACTIVITY_DEFINITIONS = [
  { name: "Study", icon: "book-open", sortOrder: 1 },
  { name: "Coding", icon: "code-2", sortOrder: 2 },
  { name: "Reading", icon: "library", sortOrder: 3 },
  { name: "Work", icon: "briefcase", sortOrder: 4 },
] as const;

export const TIMER_MODES = ["POMODORO", "STOPWATCH", "COUNTDOWN"] as const;
export type TimerModeValue = (typeof TIMER_MODES)[number];

export const SESSION_STATUSES = [
  "ACTIVE",
  "PAUSED",
  "COMPLETED",
  "SUPERSEDED",
  "QUARANTINED",
  "CANCELLED",
  "ABANDONED",
] as const;
export type SessionStatusValue = (typeof SESSION_STATUSES)[number];

export const SESSION_EVENT_TYPES = [
  "STARTED",
  "PAUSED",
  "RESUMED",
  "BREAK_STARTED",
  "BREAK_ENDED",
  "COMPLETED",
  "CANCELLED",
  "ABANDONED",
] as const;
export type SessionEventTypeValue = (typeof SESSION_EVENT_TYPES)[number];

export const MAX_SESSION_FOCUSED_SECONDS = 86_400; // 24 hours
export const FORWARD_CLOCK_SKEW_TOLERANCE_MS = 5 * 60 * 1000; // 5 minutes
