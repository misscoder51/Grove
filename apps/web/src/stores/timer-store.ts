"use client";

import { create } from "zustand";

interface TimerUiState {
  selectedActivityId: string | null;
  selectedMode: "POMODORO" | "STOPWATCH" | "COUNTDOWN";
  countdownMinutes: number;
  setSelectedActivityId: (id: string) => void;
  setSelectedMode: (mode: "POMODORO" | "STOPWATCH" | "COUNTDOWN") => void;
  setCountdownMinutes: (minutes: number) => void;
}

export const useTimerStore = create<TimerUiState>((set) => ({
  selectedActivityId: null,
  selectedMode: "STOPWATCH",
  countdownMinutes: 25,
  setSelectedActivityId: (selectedActivityId) => set({ selectedActivityId }),
  setSelectedMode: (selectedMode) => set({ selectedMode }),
  setCountdownMinutes: (countdownMinutes) => set({ countdownMinutes }),
}));
