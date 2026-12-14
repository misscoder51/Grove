"use client";

import {
  formatHumanDuration,
  type FocusSessionDto,
  reconstructSessionTimeline,
} from "@grove/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TimerDisplay } from "@/components/timer-display";
import { ApiError, groveApi } from "@/lib/api-client";

export default function ActiveSessionPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [completedSession, setCompletedSession] = useState<FocusSessionDto | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [actionError, setActionError] = useState<string | null>(null);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: groveApi.getMe,
    retry: false,
  });

  useEffect(() => {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      router.replace("/login");
    }
  }, [meQuery.error, router]);

  const activeQuery = useQuery({
    queryKey: ["sessions", "active"],
    queryFn: groveApi.getActiveSession,
    enabled: Boolean(meQuery.data) && !completedSession,
  });

  const session = completedSession ?? activeQuery.data ?? null;

  const timeline = useMemo(() => {
    if (!session) return null;
    return reconstructSessionTimeline(session.events, {
      supersededAt: session.supersededAt,
      nowMs,
    });
  }, [session, nowMs]);

  useEffect(() => {
    if (!timeline?.isRunningNow) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [timeline?.isRunningNow]);

  const eventMutation = useMutation({
    mutationFn: async (eventType: "PAUSED" | "RESUMED" | "COMPLETED") => {
      if (!session) throw new Error("No active session");
      const maxSeq = session.events.reduce(
        (max, e) => Math.max(max, e.sequenceNumber),
        0,
      );
      return groveApi.appendSessionEvent(session.id, {
        id: crypto.randomUUID(),
        eventType,
        sequenceNumber: maxSeq + 1,
        clientTimestamp: new Date().toISOString(),
      });
    },
    onSuccess: async (updated, eventType) => {
      setActionError(null);
      if (eventType === "COMPLETED") {
        setCompletedSession(updated);
      } else {
        queryClient.setQueryData(["sessions", "active"], updated);
      }
      await queryClient.invalidateQueries({ queryKey: ["sessions"] });
      await queryClient.invalidateQueries({ queryKey: ["contributions"] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError("Could not update session state.");
      }
    },
  });

  if (meQuery.isLoading || (activeQuery.isLoading && !completedSession)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#121110] px-6">
        <div className="h-24 w-64 rounded-[10px] bg-[#1C1A18]" />
      </div>
    );
  }

  if (!session || !timeline) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#121110] px-6 text-center">
        <p className="text-[20px] font-medium text-[#E8E0D6]">No active focus session</p>
        <p className="mt-2 text-[14px] text-[#9C9490]">
          Start a session from your dashboard whenever you&apos;re ready.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-[10px] bg-[#D4A574] px-6 text-[13px] font-medium text-[#121110] hover:bg-[#DFB78D]"
        >
          Back to Today
        </Link>
      </div>
    );
  }

  // Session Complete View (S-09)
  if (session.status === "COMPLETED") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#121110] px-6 py-12">
        <div className="w-full max-w-[440px] rounded-[10px] bg-[#1C1A18] p-6 sm:p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[rgba(139,168,136,0.12)] text-[#8BA888]">
            <Check className="h-5 w-5" strokeWidth={1.75} />
          </div>

          <h1 className="mt-4 text-[24px] font-semibold text-[#E8E0D6]">Session complete.</h1>
          <div className="mt-4 flex justify-center">
            <TimerDisplay totalSeconds={session.totalFocusedSeconds} running={false} completed />
          </div>

          <div className="mt-6 rounded-[10px] bg-[#121110] p-4 text-left space-y-2">
            <div className="flex justify-between text-[13px]">
              <span className="text-[#9C9490]">Activity</span>
              <span className="font-medium text-[#E8E0D6]">{session.activityName}</span>
            </div>
            <div className="flex justify-between text-[13px]">
              <span className="text-[#9C9490]">Focused time</span>
              <span className="font-mono-timer text-[#D4A574]">
                {formatHumanDuration(session.totalFocusedSeconds)}
              </span>
            </div>
            <div className="flex justify-between text-[13px]">
              <span className="text-[#9C9490]">Recorded events</span>
              <span className="font-mono-timer text-[#E8E0D6]">{session.events.length}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/"
              className="flex h-11 w-full items-center justify-center rounded-[10px] bg-[#D4A574] text-[13px] font-medium text-[#121110] hover:bg-[#DFB78D]"
            >
              Done
            </Link>
            <Link
              href="/history"
              className="flex h-11 w-full items-center justify-center rounded-[10px] border border-[#2E2A27] text-[13px] font-medium text-[#9C9490] hover:bg-[#262320] hover:text-[#E8E0D6]"
            >
              View in history
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isPaused = session.status === "PAUSED" || !timeline.isRunningNow;
  const elapsedSeconds = timeline.totalFocusedSeconds;
  const displaySeconds =
    session.targetDurationSeconds && session.timerMode !== "STOPWATCH"
      ? Math.max(0, session.targetDurationSeconds - elapsedSeconds)
      : elapsedSeconds;

  const progressRatio =
    session.targetDurationSeconds && session.targetDurationSeconds > 0
      ? Math.min(1, elapsedSeconds / session.targetDurationSeconds)
      : null;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#121110] px-6 py-8">
      <div className="mx-auto flex w-full max-w-[720px] items-center justify-between">
        <Link href="/" className="text-[13px] text-[#9C9490] hover:text-[#E8E0D6]">
          ← Today
        </Link>
        <span className="text-[12px] text-[#6B6360]">{session.timerMode}</span>
      </div>

      {/* Centered Timer (S-08) */}
      <div className="mx-auto flex w-full max-w-[440px] flex-col items-center text-center">
        <TimerDisplay
          totalSeconds={displaySeconds}
          running={!isPaused}
          paused={isPaused}
        />

        <p className="mt-4 text-[14px] text-[#9C9490]">
          {session.activityName}
          {isPaused ? " · Paused" : ""}
        </p>

        {progressRatio !== null ? (
          <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#262320]">
            <div
              className="h-full rounded-full bg-[#D4A574] transition-[width] duration-300 ease-out"
              style={{ width: `${Math.round(progressRatio * 100)}%` }}
            />
          </div>
        ) : null}

        {actionError ? (
          <p role="alert" className="mt-4 text-[13px] text-[#B07070]">
            {actionError}
          </p>
        ) : null}
      </div>

      {/* Control Bar */}
      <div className="mx-auto flex w-full max-w-[440px] items-center gap-3 pb-4">
        <button
          type="button"
          disabled={eventMutation.isPending}
          onClick={() => eventMutation.mutate(isPaused ? "RESUMED" : "PAUSED")}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] border border-[#D4A574] text-[13px] font-medium text-[#D4A574] transition-colors hover:bg-[rgba(212,165,116,0.12)] active:scale-[0.98] disabled:opacity-40"
        >
          {isPaused ? (
            <>
              <Play className="h-4 w-4" strokeWidth={1.5} />
              <span>Resume</span>
            </>
          ) : (
            <>
              <Pause className="h-4 w-4" strokeWidth={1.5} />
              <span>Pause</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={eventMutation.isPending}
          onClick={() => eventMutation.mutate("COMPLETED")}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] bg-[#D4A574] text-[13px] font-medium text-[#121110] transition-colors hover:bg-[#DFB78D] active:scale-[0.98] disabled:opacity-40"
        >
          <Check className="h-4 w-4" strokeWidth={1.75} />
          <span>Complete</span>
        </button>
      </div>
    </div>
  );
}
