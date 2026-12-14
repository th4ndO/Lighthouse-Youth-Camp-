"use server";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type HealthRow = { registration_id: string; reference: string; first_name: string; last_name: string; allergies: string | null; dietary: string | null; medical: string | null; medication: string | null; notes: string | null };
export type EventHealthState = { error?: string; rows?: HealthRow[] };

export async function loadEventHealth(eventId: string, _: EventHealthState, fd: FormData): Promise<EventHealthState> {
  await requireRole(["admin"]);
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 200);
  if (reason.length < 3) return { error: "Say why you need it (this is logged)." };
  const sb = await createClient();
  const { data, error } = await sb.rpc("admin_get_health", { p_event_id: eventId, p_reason: reason });
  if (error) return { error: "Couldn't load it." };
  return { rows: data as HealthRow[] };
}
