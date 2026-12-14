"use server";
import { allowSubmit, isBot } from "@/lib/interaction/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { fieldErrors } from "@/lib/validation/registration";
import { testimonySchema } from "@/lib/validation/interaction";
import type { AdminState } from "@/lib/admin/state";

const OK = "Thank you for sharing! A leader will read it before it goes up.";

export async function sendTestimony(_: AdminState, fd: FormData): Promise<AdminState> {
  const parsed = testimonySchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Check the form.", fields: fieldErrors(parsed.error) };
  if (isBot(fd)) return { ok: OK };
  if (!isSupabaseConfigured) return { ok: "SAMPLE preview: nothing was saved. This works once the database is connected." };
  if (!(await allowSubmit("testimony", 3))) return { error: "You've sent a few already. Try again a bit later." };
  const { name, body } = parsed.data;
  const { error } = await createAdminClient().from("testimonies").insert({ name, body });
  if (error) return { error: "Couldn't send. Try again." };
  return { ok: OK };
}
