"use server";
import { allowSubmit, isBot } from "@/lib/interaction/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { fieldErrors } from "@/lib/validation/registration";
import { feedbackSchema } from "@/lib/validation/interaction";
import { feedbackOpen } from "@/lib/interaction/feedback";
import type { AdminState } from "@/lib/admin/state";

const OK = "Thank you! Your feedback helps us plan the next one.";

export async function sendFeedback(eventId: string, _: AdminState, fd: FormData): Promise<AdminState> {
  const parsed = feedbackSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form.", fields: fieldErrors(parsed.error) };
  if (isBot(fd)) return { ok: OK };
  if (!isSupabaseConfigured) return { ok: "SAMPLE preview: nothing was saved. This works once the database is connected." };
  const sb = createAdminClient();
  const { data: ev } = await sb.from("events").select("id, starts_at, ends_at, published").eq("id", eventId).maybeSingle();
  if (!ev?.published || !feedbackOpen(ev)) return { error: "Feedback for this event is closed." };
  if (!(await allowSubmit(`feedback:${eventId}`, 3))) return { error: "Thanks, we've already got feedback from you." };
  const { error } = await sb.from("feedback").insert({ event_id: eventId, ...parsed.data, come_back: parsed.data.come_back ?? null });
  if (error) return { error: "Couldn't send. Try again." };
  return { ok: OK };
}
