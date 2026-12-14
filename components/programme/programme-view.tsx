"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Star, WifiOff } from "lucide-react";
import type { CampSession } from "@/lib/data/types";
import { nowAndNext, sastDayKey, SESSION_TYPE_LABEL } from "@/lib/programme";
import { formatTime } from "@/lib/utils";
import { cn } from "@/lib/utils";

export type SpeakerRef = { id: string; name: string; slug: string };
export type DayTab = { key: string; label: string; short: string };

type Props = {
  eventId: string;
  eventSlug: string;
  initial: CampSession[];
  speakers: SpeakerRef[];
  days: DayTab[];
  renderedAt: number;
  live: boolean; // Supabase configured: subscribe to changes
};

// Timeline dot per session type (brief §6). Meal/free time: cream with an outline.
const DOT: Record<string, string> = {
  worship: "bg-mustard",
  word: "bg-coral",
  workshop: "bg-sage",
  games: "bg-teal",
  meal: "bg-cream border-2 border-teal",
  free_time: "bg-cream border-2 border-teal",
  prayer: "bg-sage border-2 border-teal",
  other: "bg-teal/40",
};

const SELECT = "id, event_id, day_id, starts_at, ends_at, title, type, speaker_id, venue, description, scripture, is_updated";
const storeKey = (id: string) => `lyc:programme:${id}`;
const starKey = (id: string) => `lyc:stars:${id}`;
const LIVE_TYPES = new Set(["word", "worship", "workshop"]);
type Filter = "all" | "mine" | string;

export function ProgrammeView({ eventId, eventSlug, initial, speakers, days, renderedAt, live }: Props) {
  const [sessions, setSessions] = useState(initial);
  const [asOf, setAsOf] = useState(renderedAt);
  const [now, setNow] = useState(renderedAt);
  const [online, setOnline] = useState(true);
  const [picked, setPicked] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  // "My schedule": starred sessions, kept on this phone only.
  const [stars, setStars] = useState<Set<string>>(new Set());
  useEffect(() => {
    try {
      setStars(new Set(JSON.parse(localStorage.getItem(starKey(eventId)) ?? "[]") as string[]));
    } catch {}
  }, [eventId]);
  const toggleStar = (id: string) =>
    setStars((prev) => {
      const nextSet = new Set(prev);
      if (nextSet.has(id)) nextSet.delete(id);
      else nextSet.add(id);
      try {
        localStorage.setItem(starKey(eventId), JSON.stringify([...nextSet]));
      } catch {}
      return nextSet;
    });
  const nowRef = useRef<HTMLLIElement>(null);
  const scrolled = useRef(false);
  const speakerById = useMemo(() => new Map(speakers.map((s) => [s.id, s])), [speakers]);

  // Clock: tick every 30 s. With sample data only, ?at=2027-01-23T10:00 (SAST)
  // freezes the clock so the Now/Next view can be previewed before a real camp.
  useEffect(() => {
    const demo = live ? null : new URLSearchParams(location.search).get("at");
    const demoAt = demo && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(demo) ? Date.parse(`${demo}:00+02:00`) : NaN;
    if (!Number.isNaN(demoAt)) return setNow(demoAt);
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [live]);

  // A newer copy saved on this phone (e.g. a live update received before going offline) wins.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey(eventId)) ?? "null") as { at: number; sessions: CampSession[] } | null;
      if (saved && saved.at > renderedAt) {
        setSessions(saved.sessions);
        setAsOf(saved.at);
      }
    } catch {}
  }, [eventId, renderedAt]);

  const refetch = useCallback(async () => {
    if (!live) return;
    const { createClient } = await import("@/lib/supabase/client");
    const { data, error } = await createClient().from("sessions").select(SELECT).eq("event_id", eventId).order("starts_at");
    if (error || !data) return;
    const at = Date.now();
    setSessions(data as CampSession[]);
    setAsOf(at);
    try {
      localStorage.setItem(storeKey(eventId), JSON.stringify({ at, sessions: data }));
    } catch {}
  }, [eventId, live]);

  // Live updates: Supabase Realtime, plus a refresh when the phone comes back online
  // or the tab is reopened, and a slow poll in case the realtime socket drops.
  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      refetch();
    };
    const onOffline = () => setOnline(false);
    const onVisible = () => document.visibilityState === "visible" && refetch();
    setOnline(navigator.onLine);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);
    const poll = live ? setInterval(refetch, 120_000) : undefined;

    let cleanup: (() => void) | undefined;
    if (live) {
      import("@/lib/supabase/client").then(({ createClient }) => {
        const sb = createClient();
        const channel = sb
          .channel(`programme:${eventId}`)
          .on("postgres_changes", { event: "*", schema: "public", table: "sessions", filter: `event_id=eq.${eventId}` }, () => refetch())
          .subscribe();
        cleanup = () => {
          sb.removeChannel(channel);
        };
      });
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisible);
      if (poll) clearInterval(poll);
      cleanup?.();
    };
  }, [eventId, live, refetch]);

  const { current, next } = nowAndNext(sessions, now);
  const today = sastDayKey(new Date(now));
  const dayKeys = days.map((d) => d.key);
  const active = picked ?? (dayKeys.includes(today) ? today : dayKeys[0]);
  const allDay = sessions.filter((s) => sastDayKey(s.starts_at) === active).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const daySessions = allDay.filter((s) => filter === "all" || (filter === "mine" ? stars.has(s.id) : s.type === filter));
  const typesPresent = [...new Set(sessions.map((s) => s.type))].filter((t) => !["meal", "free_time", "other"].includes(t));
  const currentIds = new Set(current.map((s) => s.id));
  const firstNowId = daySessions.find((s) => currentIds.has(s.id))?.id;

  // Jump to what's on now, once.
  useEffect(() => {
    if (scrolled.current || !nowRef.current) return;
    scrolled.current = true;
    nowRef.current.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [active, current.length]);

  const eventOver = sessions.length > 0 && sessions.every((s) => Date.parse(s.ends_at) <= now);

  return (
    <div>
      {!online && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-mustard px-4 py-3 font-semibold">
          <WifiOff aria-hidden className="size-5" /> You&apos;re offline. This is the programme as of {formatTime(new Date(asOf))}.
        </p>
      )}

      {(current.length > 0 || next.length > 0) && !eventOver && (
        <div className="mb-5 rounded-2xl bg-teal p-4 text-cream" aria-live="polite">
          {current.length > 0 && (
            <p>
              <span className="mr-2 rounded-full bg-mustard px-2 py-0.5 text-sm font-bold text-teal">NOW</span>
              <strong>{current.map((s) => s.title).join(" · ")}</strong>
              {current[0].venue && <span> · {current[0].venue}</span>}
            </p>
          )}
          {next.length > 0 && (
            <p className={cn(current.length > 0 && "mt-1")}>
              <span className="font-semibold text-mustard">Next up {formatTime(next[0].starts_at)}:</span> {next.map((s) => s.title).join(" · ")}
              {next[0].venue && <span> · {next[0].venue}</span>}
            </p>
          )}
        </div>
      )}

      {sessions.length > 0 && (
        // Two dropdowns (native selects, so phones open their own picker) instead of rows of chips.
        <div className={cn("mb-5 grid gap-3", days.length > 1 && "grid-cols-2")}>
          {days.length > 1 && (
            <FilterSelect label="Day" value={active} onChange={setPicked}>
              {days.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.short}{d.key === today ? " (today)" : ""}
                </option>
              ))}
            </FilterSelect>
          )}
          <FilterSelect label="Show" value={filter} onChange={setFilter} highlight={filter !== "all"}>
            <option value="all">Everything</option>
            <option value="mine">★ My schedule{stars.size ? ` (${stars.size})` : ""}</option>
            {typesPresent.map((t) => (
              <option key={t} value={t}>{SESSION_TYPE_LABEL[t] ?? t}</option>
            ))}
          </FilterSelect>
        </div>
      )}

      <h2 className="sr-only">{days.find((d) => d.key === active)?.label}</h2>
      {daySessions.length === 0 ? (
        <p className="card">
          {allDay.length === 0
            ? "Nothing on the programme for this day yet."
            : filter === "mine"
              ? "You haven't starred anything on this day. Tap the ☆ on a session to add it to your schedule."
              : "Nothing of that kind on this day."}
        </p>
      ) : (
        <ol className="relative ml-2 border-l-2 border-teal pl-6">
          {daySessions.map((s) => {
            const isNow = currentIds.has(s.id);
            const past = Date.parse(s.ends_at) <= now;
            const speaker = s.speaker_id ? speakerById.get(s.speaker_id) : null;
            const starred = stars.has(s.id);
            const liveWindow = live && LIVE_TYPES.has(s.type) && now >= Date.parse(s.starts_at) - 30 * 60_000 && now <= Date.parse(s.ends_at) + 2 * 3_600_000;
            return (
              <li key={s.id} ref={s.id === firstNowId ? nowRef : undefined} className="relative mb-4 scroll-mt-40">
                <span aria-hidden className={cn("absolute -left-[33px] top-5 size-4 rounded-full", DOT[s.type] ?? DOT.other)} />
                <article
                  className={cn(
                    "card transition-shadow",
                    isNow && "shadow-[0_0_0_4px_rgba(233,196,106,0.9),0_8px_30px_rgba(233,196,106,0.45)]",
                    past && !isNow && "opacity-70",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleStar(s.id)}
                    aria-pressed={starred}
                    aria-label={`${starred ? "Remove from" : "Add to"} my schedule: ${s.title}`}
                    className="float-right -mr-2 -mt-2 inline-flex size-11 items-center justify-center rounded-full hover:bg-teal/10"
                  >
                    <Star aria-hidden className={cn("size-6", starred ? "fill-mustard text-teal" : "text-teal/60")} />
                  </button>
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    <span className="text-base">
                      <time dateTime={s.starts_at}>{formatTime(s.starts_at)}</time>–<time dateTime={s.ends_at}>{formatTime(s.ends_at)}</time>
                    </span>
                    <span className="rounded-full bg-cream-dark px-2 py-0.5">{SESSION_TYPE_LABEL[s.type] ?? s.type}</span>
                    {isNow && <span className="rounded-full bg-mustard px-2 py-0.5 font-bold">NOW</span>}
                    {s.is_updated && <span className="rounded-full bg-coral-deep px-2 py-0.5 text-white">Updated</span>}
                  </div>
                  <h3 className="mt-1 font-sans text-xl font-bold normal-case tracking-normal">{s.title}</h3>
                  {(speaker || s.venue) && (
                    <p className="mt-1">
                      {speaker && (
                        <Link href={`/speakers/${speaker.slug}`} className="font-semibold underline">{speaker.name}</Link>
                      )}
                      {speaker && s.venue && " · "}
                      {s.venue}
                    </p>
                  )}
                  {s.scripture && <p className="mt-1 text-sm font-semibold">{s.scripture}</p>}
                  {s.description && <p className="mt-2">{s.description}</p>}
                  {(liveWindow || s.type === "word" || s.type === "worship") && (
                    <p className="mt-2 flex flex-wrap gap-x-4">
                      {liveWindow && (
                        <Link href={`/live/${s.id}`} className="inline-flex min-h-11 items-center font-bold underline">
                          Ask a question &amp; vote
                        </Link>
                      )}
                      {(s.type === "word" || s.type === "worship") && (
                        <Link href={`/events/${eventSlug}/sessions/${s.id}`} className="inline-flex min-h-11 items-center font-semibold underline">
                          Session page
                        </Link>
                      )}
                    </p>
                  )}
                </article>
              </li>
            );
          })}
        </ol>
      )}
      <p className="mt-6 text-sm">
        Times are South African time. {live ? "Changes show up here automatically." : ""} Last updated {formatTime(new Date(asOf))}.
      </p>
    </div>
  );
}

function FilterSelect({ label, value, onChange, highlight, children }: {
  label: string; value: string; onChange: (v: string) => void; highlight?: boolean; children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      <span className="relative block">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "block h-12 w-full appearance-none truncate rounded-xl border-2 bg-white pl-4 pr-10 text-base font-semibold text-teal",
            "focus:border-teal focus:outline-none focus:ring-4 focus:ring-mustard",
            highlight ? "border-teal" : "border-teal/25",
          )}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2" />
      </span>
    </label>
  );
}
