"use client";
import { useEffect, useState } from "react";
import type { CampSession } from "@/lib/data/types";
import { nowAndNext, sastDayKey, SESSION_TYPE_LABEL } from "@/lib/programme";
import { formatShortDate, formatTime } from "@/lib/utils";

type Speakers = Record<string, string>;

function Card({ label, s, speakers, now }: { label: string; s: CampSession; speakers: Speakers; now: number }) {
  const otherDay = sastDayKey(s.starts_at) !== sastDayKey(new Date(now));
  return (
    <div className="rounded-card bg-cream p-5 text-left text-teal">
      <p className="text-sm font-bold uppercase tracking-widest">
        {label === "NOW" ? <span className="rounded-full bg-mustard px-2 py-0.5">NOW</span> : label}
        <span className="ml-2 font-semibold normal-case tracking-normal">
          {otherDay && `${formatShortDate(s.starts_at)}, `}
          {formatTime(s.starts_at)}–{formatTime(s.ends_at)}
        </span>
      </p>
      <p className="mt-2 text-2xl font-bold">{s.title}</p>
      <p className="mt-1">
        {[SESSION_TYPE_LABEL[s.type], s.speaker_id && speakers[s.speaker_id], s.venue].filter(Boolean).join(" · ")}
      </p>
      {s.is_updated && <p className="mt-2 inline-block rounded-full bg-coral-deep px-2 py-0.5 text-sm font-semibold text-white">Updated</p>}
    </div>
  );
}

/** The home page's "Happening now" cards. Re-checks the clock every 30 s. */
export function NowNext({ sessions, speakers, renderedAt }: { sessions: CampSession[]; speakers: Speakers; renderedAt: number }) {
  const [now, setNow] = useState(renderedAt);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const { current, next } = nowAndNext(sessions, now);
  if (!current.length && !next.length) return <p className="text-lg">That&apos;s a wrap for today&apos;s programme.</p>;
  return (
    <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2" aria-live="polite">
      {current.map((s) => <Card key={s.id} label="NOW" s={s} speakers={speakers} now={now} />)}
      {next.slice(0, current.length ? 1 : 2).map((s) => <Card key={s.id} label="Next up" s={s} speakers={speakers} now={now} />)}
    </div>
  );
}
