"use client";

import {
  formatDurationClock,
  formatHumanDuration,
  type TimerModeValue,
} from "@grove/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Briefcase, Code2, Library } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, groveApi } from "@/lib/api-client";
import { getBrowserTimezone, getOrCreateBrowserDeviceId } from "@/lib/device";
import { useTimerStore } from "@/stores/timer-store";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function ActivityIcon({ name }: { name: string }) {
  const props = { className: "h-4 w-4", strokeWidth: 1.5 };
  switch (name.toLowerCase()) {
    case "study":
      return <BookOpen {...props} />;
    case "coding":
      return <Code2 {...props} />;
    case "reading":
      return <Library {...props} />;
    default:
      return <Briefcase {...props} />;
  }
}

const TIMER_MODE_OPTIONS: Array<{
  mode: TimerModeValue;
  label: string;
  description: string;
}> = [
  { mode: "STOPWATCH", label: "Stopwatch", description: "Open-ended focus" },
  { mode: "POMODORO", label: "Pomodoro", description: "25 min interval" },
  { mode: "COUNTDOWN", label: "Countdown", description: "Custom duration" },
];

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [startError, setStartError] = useState<string | null>(null);

  const {
    selectedActivityId,
    selectedMode,
    countdownMinutes,
    setSelectedActivityId,
    setSelectedMode,
    setCountdownMinutes,
  } = useTimerStore();

  const meQuery = useQuery({ queryKey: ["me"], queryFn: groveApi.getMe });
  const activitiesQuery = useQuery({
    queryKey: ["activities"],
    queryFn: groveApi.listActivities,
  });
  const todayQuery = useQuery({
    queryKey: ["contributions", "today"],
    queryFn: groveApi.getTodayContribution,
  });
  const activeQuery = useQuery({
    queryKey: ["sessions", "active"],
    queryFn: groveApi.getActiveSession,
  });
  const recentQuery = useQuery({
    queryKey: ["sessions", "recent"],
    queryFn: () => groveApi.listSessions(),
  });

  useEffect(() => {
    if (!selectedActivityId && activitiesQuery.data && activitiesQuery.data.length > 0) {
      const study = activitiesQuery.data.find((a) => a.name === "Study");
      setSelectedActivityId((study ?? activitiesQuery.data[0]!).id);
    }
  }, [activitiesQuery.data, selectedActivityId, setSelectedActivityId]);

  const startMutation = useMutation({
    mutationFn: async () => {
      const activityId = selectedActivityId ?? activitiesQuery.data?.[0]?.id;
      if (!activityId) {
        throw new Error("Please select an activity first.");
      }

      const targetDurationSeconds =
        selectedMode === "POMODORO"
          ? (meQuery.data?.pomodoroDuration ?? 1500)
          : selectedMode === "COUNTDOWN"
            ? Math.max(1, countdownMinutes) * 60
            : null;

      return groveApi.startSession({
        id: crypto.randomUUID(),
        activityTypeId: activityId,
        timerMode: selectedMode,
        targetDurationSeconds,
        clientTimezone: getBrowserTimezone(),
        device: {
          id: getOrCreateBrowserDeviceId(),
          platform: "WEB",
          deviceName: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 80) : "Web Browser",
        },
        initialEvent: {
          id: crypto.randomUUID(),
          sequenceNumber: 1,
          clientTimestamp: new Date().toISOString(),
        },
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["sessions"] });
      router.push("/session");
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setStartError(err.message);
      } else {
        setStartError("Could not start session. Please try again.");
      }
    },
  });

  const todaySeconds = todayQuery.data?.totalFocusedSeconds ?? 0;
  const todayCount = todayQuery.data?.sessionsCount ?? 0;
  const completedSessions = (recentQuery.data ?? []).filter(
    (s) => s.status === "COMPLETED" || s.status === "SUPERSEDED",
  );

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <section>
        <h1 className="text-[24px] font-semibold leading-[1.3] text-[#E8E0D6]">
          {getGreeting()}, {meQuery.data?.displayName}
        </h1>
        <p className="mt-1 text-[13px] text-[#9C9490]">
          {todaySeconds > 0
            ? `${formatHumanDuration(todaySeconds)} of focused work logged today.`
            : "Your desk is ready whenever you are."}
        </p>
      </section>

      {/* Active / Paused Session Resume Banner */}
      {activeQuery.data ? (
        <section className="rounded-[10px] border border-[#3A3533] bg-[rgba(212,165,116,0.12)] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#D4A574]">
                {activeQuery.data.status === "PAUSED" ? "Session Paused" : "Session In Progress"}
              </p>
              <p className="mt-0.5 text-[17px] font-medium text-[#E8E0D6]">
                {activeQuery.data.activityName} ·{" "}
                <span className="font-mono-timer">
                  {formatDurationClock(activeQuery.data.totalFocusedSeconds)}
                </span>
              </p>
            </div>
            <Link
              href="/session"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-[#D4A574] px-5 text-[13px] font-medium text-[#121110] transition-colors hover:bg-[#DFB78D]"
            >
              <span>Return to session</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
        </section>
      ) : null}

      {/* Today's Progress Card */}
      <section className="rounded-[10px] bg-[#1C1A18] p-5 sm:p-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[13px] font-medium text-[#9C9490]">Today&apos;s focused time</h2>
          <span className="text-[12px] text-[#6B6360]">{todayQuery.data?.date ?? ""}</span>
        </div>
        <div className="mt-3 flex items-baseline gap-4">
          <span
            data-testid="today-focused-clock"
            className="font-mono-timer text-[32px] font-semibold leading-[1.2] text-[#E8E0D6]"
          >
            {formatDurationClock(todaySeconds)}
          </span>
          <span className="text-[13px] text-[#9C9490]">
            {todayCount} {todayCount === 1 ? "session" : "sessions"} completed
          </span>
        </div>
      </section>

      {/* Start Focus Session Launcher */}
      <section className="rounded-[10px] bg-[#1C1A18] p-5 sm:p-6">
        <h2 className="text-[20px] font-medium leading-[1.35] text-[#E8E0D6]">
          Start a focus session
        </h2>
        <p className="mt-1 text-[13px] text-[#9C9490]">
          Choose what you are working on and step into focus.
        </p>

        {/* Activity Selector */}
        <div className="mt-5">
          <p className="mb-2.5 text-[13px] font-medium text-[#9C9490]">Activity</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Activity">
            {(activitiesQuery.data ?? []).map((activity) => {
              const selected = selectedActivityId === activity.id;
              return (
                <button
                  key={activity.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSelectedActivityId(activity.id)}
                  className={`inline-flex h-11 items-center gap-2 rounded-[10px] border px-4 text-[13px] font-medium transition-colors duration-150 ${
                    selected
                      ? "border-[#D4A574] bg-[rgba(212,165,116,0.12)] text-[#D4A574]"
                      : "border-[#2E2A27] bg-[#121110] text-[#9C9490] hover:bg-[#262320] hover:text-[#E8E0D6]"
                  }`}
                >
                  <ActivityIcon name={activity.name} />
                  <span>{activity.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Timer Mode Selector */}
        <div className="mt-5">
          <p className="mb-2.5 text-[13px] font-medium text-[#9C9490]">Timer mode</p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Timer mode">
            {TIMER_MODE_OPTIONS.map((opt) => {
              const selected = selectedMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSelectedMode(opt.mode)}
                  className={`flex flex-col items-start rounded-[10px] border p-3.5 text-left transition-colors duration-150 ${
                    selected
                      ? "border-[#D4A574] bg-[rgba(212,165,116,0.12)]"
                      : "border-[#2E2A27] bg-[#121110] hover:bg-[#262320]"
                  }`}
                >
                  <span
                    className={`text-[14px] font-medium ${
                      selected ? "text-[#D4A574]" : "text-[#E8E0D6]"
                    }`}
                  >
                    {opt.label}
                  </span>
                  <span className="mt-0.5 text-[12px] text-[#9C9490]">{opt.description}</span>
                </button>
              );
            })}
          </div>
        </div>

        {selectedMode === "COUNTDOWN" ? (
          <div className="mt-4">
            <label
              htmlFor="countdown-minutes"
              className="mb-2 block text-[13px] font-medium text-[#9C9490]"
            >
              Duration (minutes)
            </label>
            <input
              id="countdown-minutes"
              type="number"
              min={1}
              max={720}
              value={countdownMinutes}
              onChange={(e) => setCountdownMinutes(Math.max(1, Number(e.target.value) || 25))}
              className="h-11 w-32 rounded-[6px] border border-[#2E2A27] bg-[#121110] px-3.5 font-mono-timer text-[15px] text-[#E8E0D6] outline-none focus:border-[#D4A574]"
            />
          </div>
        ) : null}

        {startError ? (
          <p className="mt-4 text-[13px] text-[#B07070]" role="alert">
            {startError}
          </p>
        ) : null}

        <button
          type="button"
          disabled={Boolean(activeQuery.data) || startMutation.isPending || !selectedActivityId}
          onClick={() => {
            setStartError(null);
            startMutation.mutate();
          }}
          className="mt-6 flex h-11 w-full items-center justify-center rounded-[10px] bg-[#D4A574] text-[13px] font-medium text-[#121110] transition-colors duration-150 hover:bg-[#DFB78D] active:scale-[0.98] disabled:opacity-40"
        >
          {startMutation.isPending
            ? "Starting session..."
            : activeQuery.data
              ? "Complete active session first"
              : "Start Focusing"}
        </button>
      </section>

      {/* Recent Sessions */}
      <section className="rounded-[10px] bg-[#1C1A18] p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-medium text-[#E8E0D6]">Recent sessions</h2>
          <Link href="/history" className="text-[13px] font-medium text-[#D4A574] hover:text-[#B8845A]">
            View history
          </Link>
        </div>

        {completedSessions.length === 0 ? (
          <p className="mt-4 text-[13px] text-[#9C9490]">
            No completed sessions yet. Start your first focus session above.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#2E2A27]">
            {completedSessions.slice(0, 4).map((session) => (
              <li key={session.id} className="flex items-center justify-between py-3.5">
                <div>
                  <p className="text-[14px] font-medium text-[#E8E0D6]">{session.activityName}</p>
                  <p className="text-[12px] text-[#9C9490]">
                    {new Date(session.startedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {session.completedAt
                      ? ` – ${new Date(session.completedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                      : ""}
                  </p>
                </div>
                <span className="font-mono-timer text-[15px] text-[#D4A574]">
                  {formatHumanDuration(session.totalFocusedSeconds)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
