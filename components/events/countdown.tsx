"use client";
import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), mins: Math.floor((s % 3600) / 60) };
}

/**
 * Days / hours / minutes to the event. Renders nothing on the server (time
 * differs), then ticks once a minute: cheap on battery and data.
 */
export function Countdown({ to, className }: { to: string; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const target = Date.parse(to);
  const p = now === null ? null : parts(target - now);
  const cells = [
    { label: "days", value: p?.days },
    { label: "hours", value: p?.hours },
    { label: "mins", value: p?.mins },
  ];
  return (
    <div className={className} role="timer" aria-live="off" aria-label={p ? `${p.days} days, ${p.hours} hours and ${p.mins} minutes to go` : "Countdown"}>
      <dl className="flex justify-center gap-3">
        {cells.map((c) => (
          <div key={c.label} className="min-w-20 rounded-card bg-teal px-3 py-3 text-center text-cream">
            <dt className="sr-only">{c.label}</dt>
            <dd className="font-heading text-4xl tabular-nums leading-none text-mustard">
              {c.value === undefined ? "–" : String(c.value).padStart(2, "0")}
            </dd>
            <dd aria-hidden className="mt-1 text-sm font-semibold uppercase tracking-wider">{c.label}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
