"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { getBookingByToken } from "@/lib/data/bookings";
import { guardianConsentRequest, waitlistOffer } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/send";
import { site } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken, newToken } from "@/lib/tokens";
import { formatShortDate, formatTime } from "@/lib/utils";

export type ActionState = { ok?: string; error?: string };

const MAX_POP = 5 * 1024 * 1024;
const POP_TYPES: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

/** Check the file's real first bytes, not just the browser's claimed type. */
function sniff(buf: Uint8Array) {
  if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) return "application/pdf";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  return null;
}

export async function uploadPop(token: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const b = await getBookingByToken(token);
  if (!b || b.status === "cancelled") return { error: "Booking not found." };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file first." };
  if (file.size > MAX_POP) return { error: "That file is over 5 MB. Try a smaller photo or a PDF." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type) return { error: "Please upload a PDF, JPG or PNG." };

  const sb = createAdminClient();
  const sbRate = await sb.rpc("hit_rate_limit", { p_key: `pop:${b.id}`, p_max: 10, p_window: "1 day" });
  if (sbRate.data === false) return { error: "Too many uploads today. Please contact us." };
  const path = `${b.id}/${Date.now()}.${POP_TYPES[type]}`;
  const up = await sb.storage.from("proof-of-payment").upload(path, bytes, { contentType: type, upsert: false });
  if (up.error) return { error: "Upload failed. Please try again." };
  await sb.from("registrations").update({ pop_file: path }).eq("id", b.id);
  revalidatePath(`/booking/${token}`);
  return { ok: "Thanks! We'll check it and mark your booking as paid." };
}

const editSchema = z.object({
  phone: z.string().trim().transform((v) => v.replace(/[\s()-]/g, "")).refine((v) => /^\+?\d{9,15}$/.test(v), "Check the phone number"),
  email: z.string().trim().toLowerCase().email("Check the email"),
  cell_group: z.string().trim().max(80),
  tshirt_size: z.enum(["XS", "S", "M", "L", "XL", "XXL", "XXXL"]),
  emergency_name: z.string().trim().min(1).max(80),
  emergency_relation: z.string().trim().min(1).max(40),
  emergency_phone: z.string().trim().transform((v) => v.replace(/[\s()-]/g, "")).refine((v) => /^\+?\d{9,15}$/.test(v), "Check the emergency number"),
});

export async function updateDetails(token: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const b = await getBookingByToken(token);
  if (!b || b.status === "cancelled") return { error: "Booking not found." };
  const parsed = editSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your details." };
  const { error } = await createAdminClient().from("registrations").update(parsed.data).eq("id", b.id);
  if (error) return { error: "Couldn't save. Try again." };
  revalidatePath(`/booking/${token}`);
  return { ok: "Saved." };
}

export async function acceptOffer(token: string): Promise<ActionState> {
  const b = await getBookingByToken(token);
  if (!b || !b.waitlist_offer_expires_at) return { error: "There's no offer to accept." };
  if (Date.parse(b.waitlist_offer_expires_at) < Date.now()) return { error: "Sorry, this offer has expired." };
  await createAdminClient().from("registrations").update({ waitlist_offer_expires_at: null }).eq("id", b.id);
  revalidatePath(`/booking/${token}`);
  return { ok: "Your spot is taken. See you at camp!" };
}

export async function cancelBooking(token: string, _: ActionState, formData: FormData): Promise<ActionState> {
  if (formData.get("confirm") !== "yes") return { error: "Tick the box to confirm." };
  const b = await getBookingByToken(token);
  if (!b || b.status === "cancelled") return { error: "Booking not found." };
  if (Date.parse(b.event.starts_at) < Date.now()) return { error: "The event has started. Please speak to a leader." };
  const sb = createAdminClient();
  await sb.from("registrations").update({ status: "cancelled", cancelled_at: new Date().toISOString(), waitlist_offer_expires_at: null }).eq("id", b.id);
  await offerFreedSpots(b.event.id);
  revalidatePath(`/booking/${token}`);
  return { ok: "Your booking is cancelled." };
}

/** After a cancellation, offer the spot to the next person on the waitlist and email them a fresh booking link. */
export async function offerFreedSpots(eventId: string) {
  const sb = createAdminClient();
  const { data: ids } = await sb.rpc("offer_waitlist_spots", { p_event_id: eventId });
  if (!ids?.length) return 0;
  const origin = (await headers()).get("origin") ?? site.url;
  for (const id of ids as string[]) {
    const token = newToken();
    const { data: r } = await sb
      .from("registrations")
      .update({ magic_token_hash: hashToken(token) })
      .eq("id", id)
      .select("id, first_name, reference, status, email, waitlist_offer_expires_at, is_minor, event:events(id, name, starts_at, ends_at, venue_name, price_cents, deposit_cents), consent:guardian_consents(guardian_name, guardian_email, confirmed_at)")
      .single();
    if (!r?.email) continue;
    const ev = r.event as unknown as Parameters<typeof waitlistOffer>[0] & { id: string };
    const exp = r.waitlist_offer_expires_at!;
    await sendEmail(r.email, waitlistOffer(ev, r, `${origin}/booking/${token}`, `${formatShortDate(exp)} ${formatTime(exp)}`), {
      template: "waitlist_offer", registrationId: r.id, eventId: ev.id,
    });
    // Minors on the waitlist never got a consent request: send it now.
    const consent = (Array.isArray(r.consent) ? r.consent[0] : r.consent) as { guardian_name: string; guardian_email: string; confirmed_at: string | null } | null;
    if (r.is_minor && consent && !consent.confirmed_at) await sendConsentRequest(r.id, origin);
  }
  return ids.length;
}

/** (Re)send the guardian consent email with a fresh link. */
export async function sendConsentRequest(registrationId: string, origin: string) {
  const sb = createAdminClient();
  const token = newToken();
  const { data: c } = await sb
    .from("guardian_consents")
    .update({ token_hash: hashToken(token) })
    .eq("registration_id", registrationId)
    .is("confirmed_at", null)
    .select("guardian_name, guardian_email, registration:registrations(id, first_name, last_name, event:events(id, name, starts_at, ends_at, venue_name, price_cents, deposit_cents))")
    .maybeSingle();
  if (!c) return false;
  const reg = c.registration as unknown as { id: string; first_name: string; last_name: string; event: Parameters<typeof guardianConsentRequest>[0] & { id: string } };
  await sendEmail(c.guardian_email, guardianConsentRequest(reg.event, reg, c.guardian_name, `${origin}/consent/${token}`), {
    template: "guardian_consent_request", registrationId: reg.id, eventId: reg.event.id,
  });
  return true;
}

export async function resendConsent(token: string): Promise<ActionState> {
  const b = await getBookingByToken(token);
  if (!b || !b.is_minor || !b.consent || b.consent.confirmed_at) return { error: "Nothing to resend." };
  const rate = await createAdminClient().rpc("hit_rate_limit", { p_key: `consent-resend:${b.id}`, p_max: 3, p_window: "1 day" });
  if (rate.data === false) return { error: "We've already resent it a few times today." };
  const origin = (await headers()).get("origin") ?? site.url;
  await sendConsentRequest(b.id, origin);
  return { ok: `Sent again to ${b.consent.guardian_email}.` };
}

