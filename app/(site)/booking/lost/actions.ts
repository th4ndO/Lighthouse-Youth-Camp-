"use server";
import { z } from "zod";
import { mintBookingLink } from "@/lib/booking-links";
import { bookingLink } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/send";
import { clientIp } from "@/lib/request";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createAdminClient } from "@/lib/supabase/admin";

export type LostState = { ok?: string; error?: string };

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter the email you registered with"),
  reference: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,8}\d{2}-\d{4}$/, "Booking references look like LYC27-0042"),
});

// Same answer whether or not a booking matched, so this can't be used to find out who registered.
const DONE = "If those details match a booking, we've emailed a new link. Check your spam folder too.";

export async function requestBookingLink(_: LostState, fd: FormData): Promise<LostState> {
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (!isSupabaseConfigured) return { ok: DONE };
  const sb = createAdminClient();
  const ip = await clientIp();
  const [a, b] = await Promise.all([
    sb.rpc("hit_rate_limit", { p_key: `lost:ip:${ip}`, p_max: 10, p_window: "1 hour" }),
    sb.rpc("hit_rate_limit", { p_key: `lost:email:${parsed.data.email}`, p_max: 3, p_window: "1 hour" }),
  ]);
  if (a.data === false || b.data === false) return { error: "Too many requests. Please try again later." };

  const { data: r } = await sb
    .from("registrations")
    .select("id, first_name, reference, status, email, event:events(id, name)")
    .eq("reference", parsed.data.reference)
    .eq("email", parsed.data.email)
    .is("anonymised_at", null)
    .maybeSingle();
  if (r?.email) {
    const ev = r.event as unknown as { id: string; name: string };
    const url = await mintBookingLink(r.id, "lost_link");
    await sendEmail(r.email, bookingLink(ev, r, url), { template: "booking_link", registrationId: r.id, eventId: ev.id });
  }
  return { ok: DONE };
}
