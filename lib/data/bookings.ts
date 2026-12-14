import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken, looksLikeToken } from "@/lib/tokens";

/** Server-only lookups by magic-link token (service role, after token check). */

export type Booking = {
  id: string;
  reference: string;
  status: "pending" | "confirmed" | "waitlist" | "cancelled";
  first_name: string;
  last_name: string;
  dob: string;
  phone: string | null;
  email: string | null;
  cell_group: string | null;
  tshirt_size: string | null;
  emergency_name: string | null;
  emergency_relation: string | null;
  emergency_phone: string | null;
  payment_status: "unpaid" | "deposit" | "paid" | "waived";
  amount_paid_cents: number;
  pop_file: string | null;
  checked_in_at: string | null;
  is_minor: boolean;
  waitlist_offer_expires_at: string | null;
  waitlist_offer_lapsed_at: string | null;
  event: {
    id: string; slug: string; name: string; starts_at: string; ends_at: string; venue_name: string | null;
    venue_address: string | null; price_cents: number; deposit_cents: number | null; allow_pay_at_gate: boolean;
    what_to_bring: string[]; departure_info: string | null; year_tag: string | null;
  };
  consent: { guardian_name: string; guardian_email: string; confirmed_at: string | null; consent_media: boolean } | null;
};

const BOOKING_SELECT =
  "id, reference, status, first_name, last_name, dob, phone, email, cell_group, tshirt_size, emergency_name, emergency_relation, emergency_phone, payment_status, amount_paid_cents, pop_file, checked_in_at, is_minor, waitlist_offer_expires_at, waitlist_offer_lapsed_at, event:events(id, slug, name, starts_at, ends_at, venue_name, venue_address, price_cents, deposit_cents, allow_pay_at_gate, what_to_bring, departure_info, year_tag), consent:guardian_consents(guardian_name, guardian_email, confirmed_at, consent_media)";

export async function getBookingByToken(token: string): Promise<Booking | null> {
  if (!looksLikeToken(token)) return null;
  const sb = createAdminClient();
  const hash = hashToken(token);
  // The first email's link is on the registration; later emails' links are in booking_tokens.
  let { data } = await sb.from("registrations").select(BOOKING_SELECT).eq("magic_token_hash", hash).is("anonymised_at", null).maybeSingle();
  if (!data) {
    const { data: t } = await sb.from("booking_tokens").select("registration_id").eq("token_hash", hash).maybeSingle();
    if (t) ({ data } = await sb.from("registrations").select(BOOKING_SELECT).eq("id", t.registration_id).is("anonymised_at", null).maybeSingle());
  }
  if (!data) return null;
  const d = data as unknown as Booking & { consent: Booking["consent"] | Booking["consent"][] };
  return { ...d, consent: Array.isArray(d.consent) ? (d.consent[0] ?? null) : d.consent };
}

export type ConsentView = {
  id: string;
  registration_id: string;
  guardian_name: string;
  consent_attend: boolean;
  consent_medical: boolean;
  consent_media: boolean;
  consent_conduct: boolean;
  confirmed_at: string | null;
  registration: { first_name: string; last_name: string; dob: string; status: string; event: { name: string; starts_at: string; ends_at: string; venue_name: string | null; slug: string } };
};

export async function getConsentByToken(token: string): Promise<ConsentView | null> {
  if (!looksLikeToken(token)) return null;
  const { data } = await createAdminClient()
    .from("guardian_consents")
    .select("id, registration_id, guardian_name, consent_attend, consent_medical, consent_media, consent_conduct, confirmed_at, registration:registrations(first_name, last_name, dob, status, event:events(name, starts_at, ends_at, venue_name, slug))")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  return (data as unknown as ConsentView) ?? null;
}

/** Amount still owed for a booking. */
export function amountDue(b: Pick<Booking, "event" | "amount_paid_cents" | "payment_status">) {
  if (b.payment_status === "paid" || b.payment_status === "waived") return 0;
  return Math.max(0, b.event.price_cents - b.amount_paid_cents);
}
