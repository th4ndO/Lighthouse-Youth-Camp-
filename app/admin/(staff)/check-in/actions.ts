"use server";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type CheckinRow = { id: string; reference: string; first_name: string; last_name: string; status: string; payment_status: string; checked_in_at: string | null };

/** Name + ticket only (no contact or health data), via the limited database function. */
export async function lookup(eventId: string, query: string): Promise<{ rows?: CheckinRow[]; error?: string }> {
  await requireRole(["admin", "checkin"]);
  const q = query.trim().slice(0, 60);
  if (q.length < 2) return { rows: [] };
  const sb = await createClient();
  const { data, error } = await sb.rpc("checkin_lookup", { p_event_id: eventId, p_query: q });
  if (error) return { error: "Couldn't search. Check your signal and try again." };
  return { rows: data as CheckinRow[] };
}

export async function mark(registrationId: string, arrived: boolean): Promise<{ at?: string | null; error?: string }> {
  await requireRole(["admin", "checkin"]);
  const sb = await createClient();
  const { data, error } = await sb.rpc("checkin_mark", { p_registration_id: registrationId, p_arrived: arrived });
  if (error) return { error: "Couldn't save. Try again." };
  return { at: data as string | null };
}
