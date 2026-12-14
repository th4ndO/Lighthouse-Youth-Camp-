"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbError, formObject, invalid, refreshPublic } from "@/lib/admin/server";
import type { AdminState } from "@/lib/admin/state";
import { repackDay, sastDayKey } from "@/lib/programme";
import { sessionSchema } from "@/lib/validation/admin";

const EDITORS = ["admin", "editor"] as const;

function refresh() {
  revalidatePath("/admin/programme");
  refreshPublic();
}

async function eventFor(sb: Awaited<ReturnType<typeof createClient>>, eventId: string) {
  const { data } = await sb.from("events").select("id, starts_at, ends_at").eq("id", eventId).maybeSingle();
  return data;
}

export async function saveSession(eventId: string, id: string | null, _: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole([...EDITORS]);
  const parsed = sessionSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const sb = await createClient();
  const ev = await eventFor(sb, eventId);
  if (!ev) return { error: "Event not found." };
  const day = sastDayKey(parsed.data.starts_at);
  if (day < sastDayKey(ev.starts_at) || day > sastDayKey(ev.ends_at)) return { error: "That day is outside the event's dates.", fields: { date: "Outside the event" } };

  const row = { ...parsed.data, event_id: eventId, updated_at: new Date().toISOString() };
  const { error } = id ? await sb.from("sessions").update(row).eq("id", id).eq("event_id", eventId) : await sb.from("sessions").insert(row);
  if (error) return dbError(error);
  refresh();
  redirect(`/admin/programme?event=${eventId}&day=${day}&saved=1`);
}

export async function deleteSession(eventId: string, id: string): Promise<AdminState> {
  await requireRole([...EDITORS]);
  const sb = await createClient();
  const { error } = await sb.from("sessions").delete().eq("id", id).eq("event_id", eventId);
  if (error) return dbError(error);
  refresh();
  return { ok: "Deleted." };
}

/**
 * Save a new order for one day (drag and drop, or the up/down buttons).
 * Times are re-packed so the day keeps its start time and gaps. Moved
 * sessions get the "Updated" badge if the event is under way or starts within a day.
 */
export async function reorderDay(eventId: string, orderedIds: string[]): Promise<AdminState> {
  await requireRole([...EDITORS]);
  const sb = await createClient();
  const ev = await eventFor(sb, eventId);
  if (!ev) return { error: "Event not found." };
  const { data } = await sb.from("sessions").select("id, starts_at, ends_at").eq("event_id", eventId).in("id", orderedIds);
  const rows = data ?? [];
  if (rows.length !== orderedIds.length || new Set(rows.map((r) => sastDayKey(r.starts_at))).size !== 1) return { error: "Reload the page and try again." };
  const byId = new Map(rows.map((r) => [r.id, r]));
  const changes = repackDay(orderedIds.map((id) => byId.get(id)!));
  const markUpdated = Date.parse(ev.starts_at) - Date.now() < 86_400_000 && Date.parse(ev.ends_at) > Date.now();
  for (const c of changes) {
    const { error } = await sb
      .from("sessions")
      .update({ starts_at: c.starts_at, ends_at: c.ends_at, updated_at: new Date().toISOString(), ...(markUpdated ? { is_updated: true } : {}) })
      .eq("id", c.id);
    if (error) return dbError(error);
  }
  refresh();
  return { ok: changes.length ? "Order saved." : "No change." };
}

export async function clearUpdatedBadges(eventId: string): Promise<AdminState> {
  await requireRole([...EDITORS]);
  const sb = await createClient();
  const { error } = await sb.from("sessions").update({ is_updated: false }).eq("event_id", eventId).eq("is_updated", true);
  if (error) return dbError(error);
  refresh();
  return { ok: "Badges cleared." };
}

/** Delete from the edit page, then go back to the day. */
export async function deleteSessionAndReturn(eventId: string, id: string): Promise<AdminState> {
  const r = await deleteSession(eventId, id);
  if (r.error) return r;
  redirect(`/admin/programme?event=${eventId}`);
}
