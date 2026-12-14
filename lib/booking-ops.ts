import "server-only";
// Booking operations used by several server actions and the daily cron.
// NOT a "use server" file on purpose: exports there become public endpoints.
import { mintBookingLink } from "@/lib/booking-links";
import { guardianConsentRequest, waitlistOffer } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/send";
import { site } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken, newToken } from "@/lib/tokens";
import { formatShortDate, formatTime } from "@/lib/utils";

/** After a cancellation, offer the spot to the next person on the waitlist and email them a fresh booking link. */
export async function offerFreedSpots(eventId: string) {
  const sb = createAdminClient();
  const { data: ids } = await sb.rpc("offer_waitlist_spots", { p_event_id: eventId });
  if (!ids?.length) return 0;
  for (const id of ids as string[]) {
    const { data: r } = await sb
      .from("registrations")
      .select("id, first_name, reference, status, email, waitlist_offer_expires_at, is_minor, event:events(id, name, starts_at, ends_at, venue_name, price_cents, deposit_cents), consent:guardian_consents(guardian_name, guardian_email, confirmed_at)")
      .eq("id", id)
      .single();
    if (!r?.email) continue;
    const ev = r.event as unknown as Parameters<typeof waitlistOffer>[0] & { id: string };
    const exp = r.waitlist_offer_expires_at!;
    const link = await mintBookingLink(r.id, "waitlist_offer");
    await sendEmail(r.email, waitlistOffer(ev, r, link, `${formatShortDate(exp)} ${formatTime(exp)}`), {
      template: "waitlist_offer", registrationId: r.id, eventId: ev.id,
    });
    // Minors on the waitlist never got a consent request: send it now.
    const consent = (Array.isArray(r.consent) ? r.consent[0] : r.consent) as { guardian_name: string; guardian_email: string; confirmed_at: string | null } | null;
    if (r.is_minor && consent && !consent.confirmed_at) await sendConsentRequest(r.id);
  }
  return ids.length;
}

/** (Re)send the guardian consent email with a fresh link. */
export async function sendConsentRequest(registrationId: string) {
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
  await sendEmail(c.guardian_email, guardianConsentRequest(reg.event, reg, c.guardian_name, `${site.url}/consent/${token}`), {
    template: "guardian_consent_request", registrationId: reg.id, eventId: reg.event.id,
  });
  return true;
}

