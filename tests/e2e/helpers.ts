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

/** Create (or reuse) a staff account with a role and sign in through the real login page. */
export async function signInAs(page: import("@playwright/test").Page, role: "admin" | "editor" | "checkin") {
  const email = `e2e-${role}@example.test`;
  const password = "e2e-password-123";
  const sb = db();
  const { data: list } = await sb.auth.admin.listUsers({ perPage: 200 });
  let user = list?.users.find((u) => u.email === email);
  if (!user) user = (await sb.auth.admin.createUser({ email, password, email_confirm: true })).data.user!;
  await sb.from("profiles").update({ role, name: `E2E ${role}` }).eq("user_id", user.id);
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/admin$/);
}

const minute = 60_000;
const iso = (ms: number) => new Date(Math.floor(ms / minute) * minute).toISOString();

/** A live event (started 10 days ago so it's the "next" event on the home page) with a session on now and one next. */
export async function liveEvent() {
  const sb = db();
  const { data: old } = await sb.from("events").select("id").like("slug", "e2e-live-%");
  for (const e of old ?? []) {
    await sb.from("registrations").delete().eq("event_id", e.id);
    await sb.from("events").delete().eq("id", e.id);
  }
  const id = uniq();
  const now = Date.now();
  const { data: ev } = await sb
    .from("events")
    .insert({ slug: `e2e-live-${id}`, name: `E2E Live ${id}`, type: "camp", starts_at: iso(now - 10 * 86_400_000), ends_at: iso(now + 86_400_000), price_cents: 0, published: true, ref_prefix: "ELV" })
    .select("id, slug")
    .single();
  await sb.from("sessions").insert([
    { event_id: ev!.id, title: `Now Session ${id}`, type: "word", starts_at: iso(now - 60 * minute), ends_at: iso(now + 60 * minute), venue: "Main hall" },
    { event_id: ev!.id, title: `Next Session ${id}`, type: "games", starts_at: iso(now + 90 * minute), ends_at: iso(now + 150 * minute), venue: "Field" },
  ]);
  return { id, eventId: ev!.id, slug: ev!.slug };
}


/** A confirmed booking at a live event (inserted directly: registration closes when an event starts). */
export async function liveBooking(eventId: string, first: string) {
  const ref = `ELV${String(Date.now()).slice(-6)}`.slice(0, 3) + `27-${String(Math.floor(Math.random() * 9000) + 1000)}`;
  const { data, error } = await db()
    .from("registrations")
    .insert({ event_id: eventId, reference: ref, status: "confirmed", payment_status: "waived", first_name: first, last_name: "Tester", dob: "2000-01-01", gender: "female", phone: "0820000000", email: `${first.toLowerCase()}@example.test`, emergency_name: "E", emergency_relation: "Mom", emergency_phone: "0820000001" })
    .select("id, reference")
    .single();
  if (error) throw error;
  return data;
}
