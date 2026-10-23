"use client";

import { useEffect, useRef, useState } from "react";

type ExamTimerProps = {
  expiresAt: string;
  onExpire: () => void;
  visible: boolean;
};

export default function ExamTimer({
  expiresAt,
  onExpire,
  visible,
}: ExamTimerProps) {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    Math.max(
      0,
      Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000),
    ),
  );

  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000),
      );

      setRemainingSeconds(remaining);

      if (remaining === 0) {
        clearInterval(interval);
        onExpireRef.current();
      }
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [expiresAt]);

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(
    seconds,
  ).padStart(2, "0")}`;

  return (
    <div className="flex items-center gap-space-xs rounded-[2px] border border-surface-container-highest bg-surface-container-lowest px-space-md py-1">
      <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
        schedule
      </span>

      <span
        className="text-timer-display tracking-wider text-primary"
        style={{ visibility: visible ? "visible" : "hidden" }}
      >
        {formattedTime}
      </span>

      <span className="ml-1 text-label-sm uppercase text-on-surface-variant">
        Remaining
      </span>
    </div>
  );
}
