"use server";
import { allowSubmit, isBot } from "@/lib/interaction/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { fieldErrors } from "@/lib/validation/registration";
import { prayerSchema } from "@/lib/validation/interaction";
import type { AdminState } from "@/lib/admin/state";

const OK = "Thank you. Our prayer team will pray for this.";

export async function sendPrayer(_: AdminState, fd: FormData): Promise<AdminState> {
  const parsed = prayerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Check the form.", fields: fieldErrors(parsed.error) };
  if (isBot(fd)) return { ok: OK };
  if (!isSupabaseConfigured) return { ok: "SAMPLE preview: nothing was saved. This works once the database is connected." };
  if (!(await allowSubmit("prayer", 5))) return { error: "You've sent a few already. Try again a bit later." };
  const { error } = await createAdminClient().from("prayer_requests").insert(parsed.data);
  if (error) return { error: "Couldn't send. Try again." };
  return { ok: OK };
}
