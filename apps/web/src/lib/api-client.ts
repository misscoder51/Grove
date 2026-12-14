import type {
  ActivityTypeDto,
  AppendSessionEventInput,
  DailyContributionDto,
  FocusSessionDto,
  StartSessionInput,
  UserProfileDto,
} from "@grove/shared";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let code = "HTTP_ERROR";
    let message = `Request failed (${response.status})`;
    try {
      const data = (await response.json()) as {
        error?: { code?: string; message?: string };
        message?: string;
      };
      if (data.error?.code) code = data.error.code;
      if (data.error?.message) message = data.error.message;
      else if (data.message) message = data.message;
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(response.status, code, message);
  }

  const text = await response.text();
  if (!text) return null as T;
  return JSON.parse(text) as T;
}

export const groveApi = {
  getMe: () => apiFetch<UserProfileDto>("/me"),
  listActivities: () => apiFetch<ActivityTypeDto[]>("/activities"),
  getTodayContribution: () => apiFetch<DailyContributionDto>("/contributions/today"),
  getActiveSession: async () => {
    const res = await apiFetch<{ session: FocusSessionDto | null }>("/sessions/active");
    return res.session;
  },
  listSessions: (activityTypeId?: string) => {
    const qs = activityTypeId ? `?activityTypeId=${encodeURIComponent(activityTypeId)}` : "";
    return apiFetch<FocusSessionDto[]>(`/sessions${qs}`);
  },
  getSession: (id: string) => apiFetch<FocusSessionDto>(`/sessions/${encodeURIComponent(id)}`),
  startSession: (payload: StartSessionInput) =>
    apiFetch<FocusSessionDto>("/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  appendSessionEvent: (sessionId: string, payload: AppendSessionEventInput) =>
    apiFetch<FocusSessionDto>(`/sessions/${encodeURIComponent(sessionId)}/events`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
