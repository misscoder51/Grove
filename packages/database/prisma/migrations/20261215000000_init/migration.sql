-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "FriendshipStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

-- CreateEnum
CREATE TYPE "VisibilityLevel" AS ENUM ('EVERYONE', 'FRIENDS_ONLY', 'NOBODY');

-- CreateEnum
CREATE TYPE "TimerMode" AS ENUM ('POMODORO', 'STOPWATCH', 'COUNTDOWN');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'SUPERSEDED', 'QUARANTINED', 'CANCELLED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "SessionEventType" AS ENUM ('STARTED', 'PAUSED', 'RESUMED', 'BREAK_STARTED', 'BREAK_ENDED', 'COMPLETED', 'CANCELLED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "GoalPeriod" AS ENUM ('DAILY', 'WEEKLY');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RoomType" AS ENUM ('ONE_TO_ONE', 'GROUP');

-- CreateEnum
CREATE TYPE "GroupRole" AS ENUM ('OWNER', 'MEMBER');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('FRIEND_REQUEST', 'FRIEND_ACCEPTED', 'SESSION_INVITE', 'GOAL_REMINDER', 'STREAK_WARNING', 'WEEKLY_REPORT', 'SYSTEM');

-- CreateEnum
CREATE TYPE "DevicePlatform" AS ENUM ('IOS', 'ANDROID', 'WEB');

-- CreateEnum
CREATE TYPE "MoodValue" AS ENUM ('DRAINED', 'LOW', 'STEADY', 'GOOD', 'ENERGIZED');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "deletedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMPTZ(6),
    "refreshTokenExpiresAt" TIMESTAMPTZ(6),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6),

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Profile" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "waterDailyTarget" INTEGER NOT NULL DEFAULT 8,
    "pomodoroDuration" INTEGER NOT NULL DEFAULT 1500,
    "pomodoroBreak" INTEGER NOT NULL DEFAULT 300,
    "pomodoroLongBreak" INTEGER NOT NULL DEFAULT 900,
    "focusDetectionEnabled" BOOLEAN NOT NULL DEFAULT false,
    "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
    "currentStreak" INTEGER NOT NULL DEFAULT 0,
    "longestStreak" INTEGER NOT NULL DEFAULT 0,
    "privacyActivityStatus" "VisibilityLevel" NOT NULL DEFAULT 'FRIENDS_ONLY',
    "privacyContributions" "VisibilityLevel" NOT NULL DEFAULT 'FRIENDS_ONLY',
    "privacyStreak" "VisibilityLevel" NOT NULL DEFAULT 'FRIENDS_ONLY',
    "quietHoursEnabled" BOOLEAN NOT NULL DEFAULT false,
    "quietHoursStart" TIME(6),
    "quietHoursEnd" TIME(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Device" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "platform" "DevicePlatform" NOT NULL,
    "pushToken" TEXT,
    "deviceName" TEXT,
    "appVersion" TEXT,
    "lastActiveAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityType" (
    "id" UUID NOT NULL,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'default',
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ActivityType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FocusSession" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "activityTypeId" UUID NOT NULL,
    "activityName" TEXT NOT NULL,
    "timerMode" "TimerMode" NOT NULL,
    "targetDurationSeconds" INTEGER,
    "status" "SessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "roomId" UUID,
    "goalId" UUID,
    "deviceId" UUID NOT NULL,
    "startedAt" TIMESTAMPTZ(6) NOT NULL,
    "completedAt" TIMESTAMPTZ(6),
    "supersededAt" TIMESTAMPTZ(6),
    "totalFocusedSeconds" INTEGER NOT NULL DEFAULT 0,
    "clientTimezone" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "FocusSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionEvent" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "eventType" "SessionEventType" NOT NULL,
    "sequenceNumber" INTEGER NOT NULL,
    "clientTimestamp" TIMESTAMPTZ(6) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SessionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionDailySplit" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "activeSeconds" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "SessionDailySplit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyContribution" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "totalFocusedSeconds" INTEGER NOT NULL DEFAULT 0,
    "goalCompleted" BOOLEAN NOT NULL DEFAULT false,
    "sessionsCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "DailyContribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Goal" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "activityTypeId" UUID NOT NULL,
    "period" "GoalPeriod" NOT NULL,
    "targetDurationSeconds" INTEGER NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "status" "GoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "completedAt" TIMESTAMPTZ(6),
    "deletedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Friendship" (
    "id" UUID NOT NULL,
    "userId1" TEXT NOT NULL,
    "userId2" TEXT NOT NULL,
    "status" "FriendshipStatus" NOT NULL DEFAULT 'PENDING',
    "actionUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Friendship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Block" (
    "id" UUID NOT NULL,
    "blockerId" TEXT NOT NULL,
    "blockedId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Block_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Group" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdBy" TEXT,
    "maxMembers" INTEGER NOT NULL DEFAULT 12,
    "deletedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Group_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GroupMembership" (
    "id" UUID NOT NULL,
    "groupId" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "GroupRole" NOT NULL DEFAULT 'MEMBER',
    "joinedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GroupMembership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Room" (
    "id" UUID NOT NULL,
    "type" "RoomType" NOT NULL,
    "groupId" UUID,
    "createdBy" TEXT,
    "closedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Room_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoomParticipation" (
    "id" UUID NOT NULL,
    "roomId" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMPTZ(6),

    CONSTRAINT "RoomParticipation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatMessage" (
    "id" UUID NOT NULL,
    "roomId" UUID NOT NULL,
    "senderId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMPTZ(6),
    "deletedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MoodEntry" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "value" "MoodValue" NOT NULL,
    "sessionId" UUID,
    "date" DATE NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MoodEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WaterEntry" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "amountMl" INTEGER NOT NULL DEFAULT 250,
    "date" DATE NOT NULL,
    "deletedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "WaterEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyReport" (
    "id" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "weekStartDate" DATE NOT NULL,
    "weekEndDate" DATE NOT NULL,
    "totalFocusedSeconds" INTEGER NOT NULL,
    "previousWeekFocusedSeconds" INTEGER NOT NULL,
    "sessionsCompleted" INTEGER NOT NULL,
    "goalsCompleted" INTEGER NOT NULL,
    "totalGoals" INTEGER NOT NULL,
    "streakAtEndOfWeek" INTEGER NOT NULL,
    "bestDayDate" DATE,
    "bestDayFocusedSeconds" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE INDEX "user_deletedAt_idx" ON "user"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE INDEX "account_userId_idx" ON "account"("userId");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "Profile_userId_key" ON "Profile"("userId");

-- CreateIndex
CREATE INDEX "Device_userId_idx" ON "Device"("userId");

-- CreateIndex
CREATE INDEX "Device_userId_revokedAt_idx" ON "Device"("userId", "revokedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Device_id_userId_key" ON "Device"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Device_userId_pushToken_key" ON "Device"("userId", "pushToken") WHERE ("pushToken" IS NOT NULL);

-- CreateIndex
CREATE INDEX "ActivityType_userId_isArchived_idx" ON "ActivityType"("userId", "isArchived");

-- CreateIndex
CREATE UNIQUE INDEX "ActivityType_userId_name_key" ON "ActivityType"("userId", "name") WHERE ("userId" IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "ActivityType_builtin_name_key" ON "ActivityType"("name") WHERE ("userId" IS NULL);

-- CreateIndex
CREATE INDEX "FocusSession_userId_startedAt_idx" ON "FocusSession"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "FocusSession_userId_activityTypeId_startedAt_idx" ON "FocusSession"("userId", "activityTypeId", "startedAt");

-- CreateIndex
CREATE INDEX "FocusSession_userId_status_idx" ON "FocusSession"("userId", "status");

-- CreateIndex
CREATE INDEX "FocusSession_activityTypeId_idx" ON "FocusSession"("activityTypeId");

-- CreateIndex
CREATE INDEX "FocusSession_roomId_idx" ON "FocusSession"("roomId");

-- CreateIndex
CREATE INDEX "FocusSession_goalId_idx" ON "FocusSession"("goalId");

-- CreateIndex
CREATE INDEX "FocusSession_deviceId_userId_idx" ON "FocusSession"("deviceId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "FocusSession_id_userId_key" ON "FocusSession"("id", "userId");

-- CreateIndex
CREATE INDEX "SessionEvent_sessionId_clientTimestamp_idx" ON "SessionEvent"("sessionId", "clientTimestamp");

-- CreateIndex
CREATE INDEX "SessionEvent_sessionId_createdAt_idx" ON "SessionEvent"("sessionId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SessionEvent_sessionId_sequenceNumber_key" ON "SessionEvent"("sessionId", "sequenceNumber");

-- CreateIndex
CREATE INDEX "SessionDailySplit_userId_date_idx" ON "SessionDailySplit"("userId", "date");

-- CreateIndex
CREATE INDEX "SessionDailySplit_sessionId_userId_idx" ON "SessionDailySplit"("sessionId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "SessionDailySplit_sessionId_date_key" ON "SessionDailySplit"("sessionId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "DailyContribution_userId_date_key" ON "DailyContribution"("userId", "date");

-- CreateIndex
CREATE INDEX "Goal_userId_period_startDate_idx" ON "Goal"("userId", "period", "startDate");

-- CreateIndex
CREATE INDEX "Goal_userId_status_endDate_idx" ON "Goal"("userId", "status", "endDate");

-- CreateIndex
CREATE INDEX "Goal_userId_updatedAt_idx" ON "Goal"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "Goal_activityTypeId_idx" ON "Goal"("activityTypeId");

-- CreateIndex
CREATE INDEX "Friendship_userId1_status_idx" ON "Friendship"("userId1", "status");

-- CreateIndex
CREATE INDEX "Friendship_userId2_status_idx" ON "Friendship"("userId2", "status");

-- CreateIndex
CREATE INDEX "Friendship_actionUserId_idx" ON "Friendship"("actionUserId");

-- CreateIndex
CREATE UNIQUE INDEX "Friendship_userId1_userId2_key" ON "Friendship"("userId1", "userId2");

-- CreateIndex
CREATE INDEX "Block_blockedId_idx" ON "Block"("blockedId");

-- CreateIndex
CREATE UNIQUE INDEX "Block_blockerId_blockedId_key" ON "Block"("blockerId", "blockedId");

-- CreateIndex
CREATE INDEX "Group_createdBy_idx" ON "Group"("createdBy");

-- CreateIndex
CREATE INDEX "Group_deletedAt_idx" ON "Group"("deletedAt");

-- CreateIndex
CREATE INDEX "GroupMembership_userId_idx" ON "GroupMembership"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "GroupMembership_single_owner_idx" ON "GroupMembership"("groupId") WHERE ("role" = 'OWNER');

-- CreateIndex
CREATE UNIQUE INDEX "GroupMembership_groupId_userId_key" ON "GroupMembership"("groupId", "userId");

-- CreateIndex
CREATE INDEX "Room_groupId_closedAt_idx" ON "Room"("groupId", "closedAt");

-- CreateIndex
CREATE INDEX "Room_createdBy_idx" ON "Room"("createdBy");

-- CreateIndex
CREATE UNIQUE INDEX "Room_active_group_idx" ON "Room"("groupId") WHERE ("closedAt" IS NULL AND "groupId" IS NOT NULL);

-- CreateIndex
CREATE INDEX "RoomParticipation_active_room_idx" ON "RoomParticipation"("roomId") WHERE ("leftAt" IS NULL);

-- CreateIndex
CREATE INDEX "RoomParticipation_roomId_leftAt_idx" ON "RoomParticipation"("roomId", "leftAt");

-- CreateIndex
CREATE INDEX "RoomParticipation_userId_joinedAt_idx" ON "RoomParticipation"("userId", "joinedAt");

-- CreateIndex
CREATE INDEX "ChatMessage_roomId_createdAt_idx" ON "ChatMessage"("roomId", "createdAt");

-- CreateIndex
CREATE INDEX "ChatMessage_createdAt_idx" ON "ChatMessage"("createdAt");

-- CreateIndex
CREATE INDEX "ChatMessage_senderId_idx" ON "ChatMessage"("senderId");

-- CreateIndex
CREATE INDEX "Notification_userId_read_createdAt_idx" ON "Notification"("userId", "read", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_type_createdAt_idx" ON "Notification"("userId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_updatedAt_idx" ON "Notification"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationPreference_userId_type_key" ON "NotificationPreference"("userId", "type");

-- CreateIndex
CREATE INDEX "MoodEntry_userId_date_idx" ON "MoodEntry"("userId", "date");

-- CreateIndex
CREATE INDEX "MoodEntry_sessionId_idx" ON "MoodEntry"("sessionId");

-- CreateIndex
CREATE INDEX "WaterEntry_userId_date_idx" ON "WaterEntry"("userId", "date");

-- CreateIndex
CREATE INDEX "WaterEntry_userId_updatedAt_idx" ON "WaterEntry"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyReport_userId_weekStartDate_key" ON "WeeklyReport"("userId", "weekStartDate");

-- CreateIndex
CREATE INDEX "AuditLog_userId_createdAt_idx" ON "AuditLog"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityType" ADD CONSTRAINT "ActivityType_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_activityTypeId_fkey" FOREIGN KEY ("activityTypeId") REFERENCES "ActivityType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_deviceId_userId_fkey" FOREIGN KEY ("deviceId", "userId") REFERENCES "Device"("id", "userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionEvent" ADD CONSTRAINT "SessionEvent_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "FocusSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionDailySplit" ADD CONSTRAINT "SessionDailySplit_sessionId_userId_fkey" FOREIGN KEY ("sessionId", "userId") REFERENCES "FocusSession"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionDailySplit" ADD CONSTRAINT "SessionDailySplit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyContribution" ADD CONSTRAINT "DailyContribution_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_activityTypeId_fkey" FOREIGN KEY ("activityTypeId") REFERENCES "ActivityType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_userId1_fkey" FOREIGN KEY ("userId1") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_userId2_fkey" FOREIGN KEY ("userId2") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_actionUserId_fkey" FOREIGN KEY ("actionUserId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Block" ADD CONSTRAINT "Block_blockerId_fkey" FOREIGN KEY ("blockerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Block" ADD CONSTRAINT "Block_blockedId_fkey" FOREIGN KEY ("blockedId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Group" ADD CONSTRAINT "Group_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupMembership" ADD CONSTRAINT "GroupMembership_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupMembership" ADD CONSTRAINT "GroupMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomParticipation" ADD CONSTRAINT "RoomParticipation_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomParticipation" ADD CONSTRAINT "RoomParticipation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoodEntry" ADD CONSTRAINT "MoodEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoodEntry" ADD CONSTRAINT "MoodEntry_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "FocusSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WaterEntry" ADD CONSTRAINT "WaterEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyReport" ADD CONSTRAINT "WeeklyReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ============================================================================
-- PostgreSQL CHECK Constraints (Canonical invariants from PRISMA_SCHEMA_NOTES.md)
-- ============================================================================

-- Friendship canonical pair & actor validation
ALTER TABLE "Friendship"
  ADD CONSTRAINT "Friendship_canonical_pair_check"
  CHECK ("userId1" < "userId2");

ALTER TABLE "Friendship"
  ADD CONSTRAINT "Friendship_action_user_check"
  CHECK ("actionUserId" = "userId1" OR "actionUserId" = "userId2");

-- Block self-block prevention
ALTER TABLE "Block"
  ADD CONSTRAINT "Block_no_self_block_check"
  CHECK ("blockerId" <> "blockedId");

-- Profile positive thresholds
ALTER TABLE "Profile"
  ADD CONSTRAINT "Profile_positive_targets_check"
  CHECK (
    "waterDailyTarget" > 0
    AND "pomodoroDuration" > 0
    AND "pomodoroBreak" > 0
    AND "pomodoroLongBreak" > 0
    AND "currentStreak" >= 0
    AND "longestStreak" >= 0
  );

-- FocusSession sanity checks (QUARANTINED exempt from completedAt >= startedAt due to clock skew)
ALTER TABLE "FocusSession"
  ADD CONSTRAINT "FocusSession_target_positive_check"
  CHECK ("targetDurationSeconds" IS NULL OR "targetDurationSeconds" > 0);

ALTER TABLE "FocusSession"
  ADD CONSTRAINT "FocusSession_focused_nonnegative_check"
  CHECK ("totalFocusedSeconds" >= 0);

ALTER TABLE "FocusSession"
  ADD CONSTRAINT "FocusSession_completed_after_started_check"
  CHECK (
    "completedAt" IS NULL
    OR "status" = 'QUARANTINED'
    OR "completedAt" >= "startedAt"
  );

-- SessionEvent monotonic sequence floor
ALTER TABLE "SessionEvent"
  ADD CONSTRAINT "SessionEvent_sequence_positive_check"
  CHECK ("sequenceNumber" >= 1);

-- SessionDailySplit & DailyContribution non-negative invariants
ALTER TABLE "SessionDailySplit"
  ADD CONSTRAINT "SessionDailySplit_active_nonnegative_check"
  CHECK ("activeSeconds" >= 0);

ALTER TABLE "DailyContribution"
  ADD CONSTRAINT "DailyContribution_nonnegative_check"
  CHECK ("totalFocusedSeconds" >= 0 AND "sessionsCount" >= 0);

-- Goal invariants
ALTER TABLE "Goal"
  ADD CONSTRAINT "Goal_target_positive_check"
  CHECK ("targetDurationSeconds" > 0);

ALTER TABLE "Goal"
  ADD CONSTRAINT "Goal_date_range_check"
  CHECK ("endDate" >= "startDate");

-- Group & Room invariants
ALTER TABLE "Group"
  ADD CONSTRAINT "Group_name_length_check"
  CHECK (char_length("name") > 0 AND char_length("name") <= 40);

ALTER TABLE "Group"
  ADD CONSTRAINT "Group_description_length_check"
  CHECK ("description" IS NULL OR char_length("description") <= 200);

ALTER TABLE "Group"
  ADD CONSTRAINT "Group_max_members_positive_check"
  CHECK ("maxMembers" > 0);

ALTER TABLE "Room"
  ADD CONSTRAINT "Room_type_group_consistency_check"
  CHECK (
    ("type" = 'GROUP' AND "groupId" IS NOT NULL)
    OR ("type" = 'ONE_TO_ONE' AND "groupId" IS NULL)
  );

-- ChatMessage length invariant
ALTER TABLE "ChatMessage"
  ADD CONSTRAINT "ChatMessage_content_length_check"
  CHECK (char_length("content") > 0 AND char_length("content") <= 280);

-- WaterEntry positive amount
ALTER TABLE "WaterEntry"
  ADD CONSTRAINT "WaterEntry_amount_positive_check"
  CHECK ("amountMl" > 0);

-- WeeklyReport sanity invariants
ALTER TABLE "WeeklyReport"
  ADD CONSTRAINT "WeeklyReport_date_range_check"
  CHECK ("weekEndDate" >= "weekStartDate");

ALTER TABLE "WeeklyReport"
  ADD CONSTRAINT "WeeklyReport_nonnegative_metrics_check"
  CHECK (
    "totalFocusedSeconds" >= 0
    AND "previousWeekFocusedSeconds" >= 0
    AND "sessionsCompleted" >= 0
    AND "goalsCompleted" >= 0
    AND "totalGoals" >= 0
    AND "streakAtEndOfWeek" >= 0
    AND "bestDayFocusedSeconds" >= 0
  );
