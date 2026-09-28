"use client";

import { useEffect, useRef, useState } from "react";

type ExamTimerProps = {
  expiresAt: string;
  onExpire: () => void;
};

export default function ExamTimer({ expiresAt, onExpire }: ExamTimerProps) {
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
    <div className="rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
        Time remaining
      </p>

      <p className="mt-1 font-mono text-xl font-semibold text-gray-900">
        {formattedTime}
      </p>
    </div>
  );
}
