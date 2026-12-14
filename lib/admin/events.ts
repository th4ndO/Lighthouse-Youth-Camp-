import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type EventOption = { id: string; name: string; starts_at: string; ends_at: string; price_cents: number; deposit_cents: number | null };

/** All events for an admin picker, plus the chosen one (default: the next or current event, else the latest). */
export async function pickEvent(sb: SupabaseClient, wanted?: string) {
  const { data } = await sb.from("events").select("id, name, starts_at, ends_at, price_cents, deposit_cents").order("starts_at", { ascending: false });
  const events = (data ?? []) as EventOption[];
  const now = Date.now();
  const upcoming = events.filter((e) => Date.parse(e.ends_at) >= now).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const event = events.find((e) => e.id === wanted) ?? upcoming[0] ?? events[0] ?? null;
  return { events, event };
}
