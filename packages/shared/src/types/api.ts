import type {
  SessionEventTypeValue,
  SessionStatusValue,
  TimerModeValue,
} from "../constants/grove.js";

export interface UserProfileDto {
  userId: string;
  email: string;
  displayName: string;
  timezone: string;
  pomodoroDuration: number;
  pomodoroBreak: number;
  pomodoroLongBreak: number;
  currentStreak: number;
  longestStreak: number;
}

export interface ActivityTypeDto {
  id: string;
  name: string;
  icon: string;
  isBuiltIn: boolean;
  sortOrder: number;
}

export interface SessionEventDto {
  id: string;
  sessionId: string;
  eventType: SessionEventTypeValue;
  sequenceNumber: number;
  clientTimestamp: string;
  createdAt: string;
}

export interface SessionDailySplitDto {
  date: string;
  activeSeconds: number;
}

export interface FocusSessionDto {
  id: string;
  userId: string;
  activityTypeId: string;
  activityName: string;
  timerMode: TimerModeValue;
  targetDurationSeconds: number | null;
  status: SessionStatusValue;
  deviceId: string;
  startedAt: string;
  completedAt: string | null;
  supersededAt: string | null;
  totalFocusedSeconds: number;
  clientTimezone: string;
  events: SessionEventDto[];
  dailySplits: SessionDailySplitDto[];
}

export interface DailyContributionDto {
  date: string;
  totalFocusedSeconds: number;
  goalCompleted: boolean;
  sessionsCount: number;
}

export interface DashboardSummaryDto {
  profile: UserProfileDto;
  todayContribution: DailyContributionDto;
  activeSession: FocusSessionDto | null;
  recentSessions: FocusSessionDto[];
}
