"use client";

interface TimerDisplayProps {
  totalSeconds: number;
  running: boolean;
  completed?: boolean;
  paused?: boolean;
}

export function TimerDisplay({
  totalSeconds,
  running,
  completed = false,
  paused = false,
}: TimerDisplayProps) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = String(Math.floor(safe / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const seconds = String(safe % 60).padStart(2, "0");

  const textColor = completed
    ? "text-[#D4A574]"
    : paused
      ? "text-[#9C9490]"
      : "text-[#E8E0D6]";

  const colonClass = running ? "colon-running" : "";

  return (
    <div
      className={`font-mono-timer text-[40px] sm:text-[48px] leading-none tracking-tight transition-colors duration-300 ${textColor}`}
      aria-live="off"
      data-testid="timer-display"
    >
      <span>{hours}</span>
      <span className={colonClass}>:</span>
      <span>{minutes}</span>
      <span className={colonClass}>:</span>
      <span>{seconds}</span>
    </div>
  );
}
