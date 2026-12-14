"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Megaphone } from "lucide-react";
import type { Announcement } from "@/lib/data/types";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";

// Plain REST call (no supabase-js) to keep every page light. Access rules only
// return announcements that are active right now; urgent sorts before info.
const QUERY = "/rest/v1/announcements?select=id,message,link,level&order=level.desc,active_from.desc&limit=1";

/** Urgent = mustard with teal text (6:1), info = teal with cream (8.9:1). */
export function LiveAnnouncementBar({ initial, live }: { initial: Announcement | null; live: boolean }) {
  const [a, setA] = useState(initial);

  useEffect(() => {
    if (!live) return;
    let stop = false;
    const check = async () => {
      if (!navigator.onLine) return;
      try {
        const res = await fetch(supabaseUrl + QUERY, { headers: { apikey: supabaseAnonKey, Authorization: `Bearer ${supabaseAnonKey}` }, cache: "no-store" });
        if (res.ok && !stop) setA(((await res.json()) as Announcement[])[0] ?? null);
      } catch {}
    };
    check();
    const t = setInterval(check, 120_000);
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [live]);

  if (!a) return null;
  const body = (
    <>
      <Megaphone aria-hidden className="size-4 shrink-0" />
      <span>{a.message}</span>
    </>
  );
  return (
    <div role={a.level === "urgent" ? "alert" : "status"} className={cn("text-sm font-semibold", a.level === "urgent" ? "bg-mustard text-teal" : "bg-teal text-cream")}>
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-2.5 text-center">
        {a.link ? (
          <Link href={a.link} className="flex items-center gap-2 underline">{body}</Link>
        ) : (
          body
        )}
      </div>
    </div>
  );
}
