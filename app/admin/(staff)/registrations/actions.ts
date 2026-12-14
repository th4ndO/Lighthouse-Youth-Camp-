"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { randToCents } from "@/lib/admin/datetime";
import type { AdminState } from "@/lib/admin/state";
import { mintBookingLink } from "@/lib/booking-links";
import { offerFreedSpots, sendConsentRequest } from "@/lib/booking-ops";
import { sendEmail } from "@/lib/email/send";
import { bookingLink, paymentConfirmed } from "@/lib/email/templates";

const REG_EMAIL_SELECT = "id, first_name, reference, status, email, event_id, event:events(id, name, starts_at, ends_at, venue_name, price_cents, deposit_cents)";
type RegForEmail = { id: string; first_name: string; reference: string; status: string; email: string | null; event: Parameters<typeof paymentConfirmed>[0] & { id: string } };

function refresh(id: string) {
  revalidatePath(`/admin/registrations/${id}`);
  revalidatePath("/admin/registrations");
}

const paymentSchema = z.object({
  payment_status: z.enum(["unpaid", "deposit", "paid", "waived"]),
  amount: z.string().optional(),
  notify: z.string().optional(),
});

export async function recordPayment(id: string, _: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole(["admin"]);
  const p = paymentSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "Choose a payment status." };
  const cents = randToCents(p.data.amount);
  if (cents === undefined) return { error: "Enter the amount in rand, e.g. 500", fields: { amount: "Amount in rand" } };

  const sb = await createClient();
  const { data: before } = await sb.from("registrations").select("payment_status, event:events(price_cents)").eq("id", id).single();
  if (!before) return { error: "Registration not found." };
  const price = (before.event as unknown as { price_cents: number }).price_cents;
  const amount = cents ?? (p.data.payment_status === "paid" ? price : p.data.payment_status === "unpaid" ? 0 : null);
  if (amount === null) return { error: "Enter the amount received.", fields: { amount: "How much was paid?" } };

  const { data: r, error } = await sb
    .from("registrations")
    .update({ payment_status: p.data.payment_status, amount_paid_cents: amount, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select(REG_EMAIL_SELECT)
    .single();
  if (error || !r) return { error: "Couldn't save. Try again." };
  // A database trigger works out pending -> confirmed (payment + parent consent): read the result.
  const { data: now } = await sb.from("registrations").select("status").eq("id", id).single();
  r.status = now?.status ?? r.status;

  let note = "";
  const newlyPaid = ["deposit", "paid"].includes(p.data.payment_status) && before.payment_status !== p.data.payment_status;
  if (newlyPaid && p.data.notify === "on" && r.email) {
    const reg = r as unknown as RegForEmail;
    const link = await mintBookingLink(reg.id, "payment_confirmed");
    await sendEmail(r.email, paymentConfirmed(reg.event, reg, link, reg.status === "confirmed"), {
      template: "payment_confirmed", registrationId: reg.id, eventId: reg.event.id,
    });
    note = " Payment email sent.";
  }
  refresh(id);
  return { ok: `Saved. Status: ${r.status}.${note}` };
}

export async function confirmConsentOnPaper(id: string, _: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole(["admin"]);
  if (fd.get("seen") !== "on") return { error: "Tick the box to confirm you have the signed form." };
  const sb = await createClient();
  const { error } = await sb
    .from("guardian_consents")
    .update({
      consent_attend: true, consent_medical: true, consent_conduct: true,
      consent_media: fd.get("media") === "on",
      confirmed_at: new Date().toISOString(),
      token_hash: null,
    })
    .eq("registration_id", id)
    .is("confirmed_at", null);
  if (error) return { error: "Couldn't save. Try again." };
  refresh(id);
  return { ok: "Consent recorded." };
}

export async function resendConsentEmail(id: string): Promise<AdminState> {
  await requireRole(["admin"]);
  const sent = await sendConsentRequest(id);
  return sent ? { ok: "Consent email sent to the parent." } : { error: "Nothing to send: consent is already confirmed or missing." };
}

export async function emailBookingLink(id: string): Promise<AdminState> {
  await requireRole(["admin"]);
  const sb = await createClient();
  const { data: r } = await sb.from("registrations").select(REG_EMAIL_SELECT).eq("id", id).single();
  if (!r?.email) return { error: "No email address on this booking." };
  const reg = r as unknown as RegForEmail;
  const link = await mintBookingLink(reg.id, "admin_resend");
  await sendEmail(r.email, bookingLink(reg.event, reg, link), { template: "booking_link", registrationId: reg.id, eventId: reg.event.id });
  return { ok: `Booking link sent to ${r.email}.` };
}

export async function cancelRegistration(id: string): Promise<AdminState> {
  await requireRole(["admin"]);
  const sb = await createClient();
  const { data: r, error } = await sb
    .from("registrations")
    .update({ status: "cancelled", cancelled_at: new Date().toISOString(), waitlist_offer_expires_at: null })
    .eq("id", id)
    .neq("status", "cancelled")
    .select("event_id")
    .maybeSingle();
  if (error) return { error: "Couldn't cancel. Try again." };
  if (!r) return { error: "Already cancelled." };
  const offered = await offerFreedSpots(r.event_id);
  refresh(id);
  // The cancel section disappears once cancelled, so report on the page itself.
  redirect(`/admin/registrations/${id}?cancelled=${offered}`);
}

export async function saveNotes(id: string, _: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole(["admin"]);
  const notes = String(fd.get("admin_notes") ?? "").trim().slice(0, 2000);
  const sb = await createClient();
  const { error } = await sb.from("registrations").update({ admin_notes: notes || null }).eq("id", id);
  if (error) return { error: "Couldn't save." };
  refresh(id);
  return { ok: "Notes saved." };
}

export async function offerSpotsNow(eventId: string): Promise<AdminState> {
  await requireRole(["admin"]);
  const n = await offerFreedSpots(eventId);
  revalidatePath("/admin/registrations");
  return n ? { ok: `Offered ${n} spot(s). They have 24 hours to accept.` } : { ok: "No free spots to offer right now." };
}

export type HealthResult = AdminState & { health?: { allergies: string | null; dietary: string | null; medical: string | null; medication: string | null; notes: string | null } | null };

/** Health info for one person. Every view is logged with the reason given. */
export async function viewHealth(id: string, _: HealthResult, fd: FormData): Promise<HealthResult> {
  await requireRole(["admin"]);
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 200);
  if (reason.length < 3) return { error: "Say why you need it (this is logged)." };
  const sb = await createClient();
  const { data, error } = await sb.rpc("admin_get_health_for", { p_registration_id: id, p_reason: reason });
  if (error) return { error: "Couldn't load it." };
  return { health: (data as HealthResult["health"][])?.[0] ?? null };
}
