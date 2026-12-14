"use client";

import { formatHumanDuration, type FocusSessionDto } from "@grove/shared";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { groveApi } from "@/lib/api-client";

function formatDayHeading(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export default function HistoryPage() {
  const [selectedActivityId, setSelectedActivityId] = useState<string | undefined>(undefined);

  const activitiesQuery = useQuery({
    queryKey: ["activities"],
    queryFn: groveApi.listActivities,
  });

  const sessionsQuery = useQuery({
    queryKey: ["sessions", "history", selectedActivityId ?? "all"],
    queryFn: () => groveApi.listSessions(selectedActivityId),
  });

  const sessions = sessionsQuery.data ?? [];
  const grouped = new Map<string, FocusSessionDto[]>();
  for (const s of sessions) {
    const label = formatDayHeading(s.startedAt);
    const list = grouped.get(label) ?? [];
    list.push(s);
    grouped.set(label, list);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold leading-[1.3] text-[#E8E0D6]">Activity</h1>
        <p className="mt-1 text-[13px] text-[#9C9490]">
          A quiet record of your completed and in-progress focus sessions.
        </p>
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedActivityId(undefined)}
          className={`h-9 rounded-[10px] border px-3.5 text-[13px] font-medium transition-colors ${
            selectedActivityId === undefined
              ? "border-[#D4A574] bg-[rgba(212,165,116,0.12)] text-[#D4A574]"
              : "border-[#2E2A27] bg-[#1C1A18] text-[#9C9490] hover:text-[#E8E0D6]"
          }`}
        >
          All
        </button>
        {(activitiesQuery.data ?? []).map((activity) => (
          <button
            key={activity.id}
            type="button"
            onClick={() => setSelectedActivityId(activity.id)}
            className={`h-9 rounded-[10px] border px-3.5 text-[13px] font-medium transition-colors ${
              selectedActivityId === activity.id
                ? "border-[#D4A574] bg-[rgba(212,165,116,0.12)] text-[#D4A574]"
                : "border-[#2E2A27] bg-[#1C1A18] text-[#9C9490] hover:text-[#E8E0D6]"
            }`}
          >
            {activity.name}
          </button>
        ))}
      </div>

      {sessionsQuery.isLoading ? (
        <div className="space-y-3">
          <div className="h-16 rounded-[10px] bg-[#1C1A18]" />
          <div className="h-16 rounded-[10px] bg-[#1C1A18]" />
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-[10px] bg-[#1C1A18] p-8 text-center">
          <p className="text-[15px] text-[#E8E0D6]">No sessions yet.</p>
          <p className="mt-1 text-[13px] text-[#9C9490]">
            Start your first focus session to see your history here.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex h-11 items-center justify-center rounded-[10px] bg-[#D4A574] px-5 text-[13px] font-medium text-[#121110] hover:bg-[#DFB78D]"
          >
            Start a Session
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {Array.from(grouped.entries()).map(([dayLabel, daySessions]) => (
            <section key={dayLabel} className="space-y-2.5">
              <h2 className="text-[13px] font-medium text-[#9C9490]">{dayLabel}</h2>
              <div className="divide-y divide-[#2E2A27] rounded-[10px] bg-[#1C1A18]">
                {daySessions.map((s) => (
                  <div
                    key={s.id}
                    data-testid="history-session-row"
                    className="flex items-center justify-between px-4 py-3.5"
                  >
                    <div>
                      <p className="text-[14px] font-medium text-[#E8E0D6]">
                        {s.activityName}
                      </p>
                      <p className="text-[12px] text-[#9C9490]">
                        {new Date(s.startedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {s.completedAt
                          ? ` – ${new Date(s.completedAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}`
                          : ""}{" "}
                        · {s.timerMode.toLowerCase()} · {s.status.toLowerCase()}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-mono-timer text-[15px] text-[#D4A574]">
                        {formatHumanDuration(s.totalFocusedSeconds)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
