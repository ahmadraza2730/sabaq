"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60) };
}

/** Days, hours and minutes until a time, ticking each minute. */
export function Countdown({ to, initialNow }: { to: string; initialNow: number }) {
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const left = new Date(to).getTime() - now;
  if (left <= 0) return <span className="font-semibold text-ok">Now</span>;
  const { d, h, m } = parts(left);
  return (
    <span className="tabular-nums" suppressHydrationWarning>
      {d > 0 && (
        <>
          <span className="stat-number text-2xl">{d}</span>
          <span className="mr-2 text-sm text-ink-soft">d</span>
        </>
      )}
      <span className="stat-number text-2xl">{h}</span>
      <span className="mr-2 text-sm text-ink-soft">h</span>
      <span className="stat-number text-2xl">{m}</span>
      <span className="text-sm text-ink-soft">m</span>
    </span>
  );
}
