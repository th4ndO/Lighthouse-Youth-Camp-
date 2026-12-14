import { createClient } from "@supabase/supabase-js";

export const db = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

/** Emails are logged to email_outbox in tests: pull the link out of the latest one. */
export async function linkFromLatestEmail(to: string, template: string, pathPrefix: string) {
  for (let i = 0; i < 20; i++) {
    const { data } = await db().from("email_outbox").select("html").eq("to_email", to).eq("template", template).order("created_at", { ascending: false }).limit(1);
    const m = data?.[0]?.html?.match(new RegExp(`https?://[^"]+${pathPrefix}[A-Za-z0-9_-]{43}`));
    if (m) return new URL(m[0]).pathname;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No ${template} email for ${to}`);
}

export const uniq = () => Math.random().toString(36).slice(2, 8);

/** Date of birth for someone `age` years old on the event start (40 days from now in fixtures). */
export function dobForAge(age: number) {
  const d = new Date(Date.now() + 40 * 86_400_000);
  d.setUTCFullYear(d.getUTCFullYear() - age);
  d.setUTCDate(d.getUTCDate() - 20);
  return d.toISOString().slice(0, 10);
}
