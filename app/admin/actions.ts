"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { loginSchema, roleSchema } from "@/lib/validation/auth";
import { requireRole } from "@/lib/auth";

export type FormState = { error?: string; ok?: string };

/** Only allow redirects back into /admin, never to other sites. */
function safeNext(next?: string) {
  return next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";
}

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return { error: "Supabase isn't connected yet. See README." };
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your details" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  // Same message for wrong email or password, so we don't reveal which accounts exist.
  if (error) return { error: "That email and password don't match. Try again." };
  redirect(safeNext(parsed.data.next));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function setRole(_: FormState, formData: FormData): Promise<FormState> {
  const me = await requireRole(["admin"]);
  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Invalid request" };
  if (parsed.data.userId === me.id) return { error: "You can't change your own role." };

  const supabase = await createClient();
  // RLS also enforces admin-only here; the check above just gives a friendlier error.
  const { error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role === "none" ? null : parsed.data.role })
    .eq("user_id", parsed.data.userId);
  if (error) return { error: "Couldn't save. Try again." };
  revalidatePath("/admin/users");
  return { ok: "Saved" };
}
