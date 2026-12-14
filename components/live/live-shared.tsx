"use client";
import { useCallback, useEffect, useState } from "react";
import type { LivePoll, LiveState } from "@/lib/interaction/live";

export function useLiveState(sessionId: string, initial: LiveState, everyMs: number, screen = false) {
  const [state, setState] = useState(initial);
  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/live/${sessionId}${screen ? "?screen=1" : ""}`, { cache: "no-store" });
      if (res.ok) setState(await res.json());
    } catch {
      /* offline: keep what we have */
    }
  }, [sessionId, screen]);
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && refresh(), everyMs);
    const onVis = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh, everyMs]);
  return [state, refresh] as const;
}

export function PollBars({ poll, large = false }: { poll: LivePoll; large?: boolean }) {
  const max = Math.max(1, poll.total);
  return (
    <ul className={large ? "mt-6 space-y-5" : "mt-3 space-y-2"}>
      {poll.options.map((o, i) => {
        const n = poll.counts?.[i] ?? 0;
        const pct = Math.round((n / max) * 100);
        return (
          <li key={i}>
            <div className={`flex justify-between gap-3 font-semibold ${large ? "text-3xl" : ""}`}>
              <span>{o}{poll.myVote === i ? " ✓" : ""}</span>
              <span>{pct}%</span>
            </div>
            <div className={`mt-1 overflow-hidden rounded-full bg-teal/10 ${large ? "h-6" : "h-3"}`}>
              <div className="h-full rounded-full bg-coral-deep" style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
      <li className={large ? "text-2xl" : "text-sm"}>{poll.total} vote{poll.total === 1 ? "" : "s"}</li>
    </ul>
  );
}

