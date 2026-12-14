import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { mintBookingLink } from "@/lib/booking-links";
import { offerFreedSpots } from "@/lib/booking-ops";
import { sendEmail } from "@/lib/email/send";
import { reminder, thankYou } from "@/lib/email/templates";
import { sastDayKey } from "@/lib/programme";
import { site } from "@/lib/site";

type Ev = { id: string; slug: string; name: string; starts_at: string; ends_at: string; venue_name: string | null; price_cents: number; deposit_cents: number | null; departure_info: string | null; what_to_bring: string[] };
type Reg = { id: string; first_name: string; reference: string; status: string; email: string | null };

const EVENT_SELECT = "id, slug, name, starts_at, ends_at, venue_name, price_cents, deposit_cents, departure_info, what_to_bring";

/** Run `fn` over items, a few at a time (keeps within email-provider rate limits). */
async function each<T>(items: T[], fn: (t: T) => Promise<void>, n = 4) {
  for (let i = 0; i < items.length; i += n) await Promise.all(items.slice(i, i + n).map(fn));
}

/** People still to get `template` for this event (so a re-run never double-sends). */
async function recipients(eventId: string, template: string, statuses: string[]): Promise<Reg[]> {
  const sb = createAdminClient();
  const [{ data: regs }, { data: sent }] = await Promise.all([
    sb.from("registrations").select("id, first_name, reference, status, email").eq("event_id", eventId).in("status", statuses).not("email", "is", null).is("anonymised_at", null),
    sb.from("email_outbox").select("registration_id").eq("event_id", eventId).eq("template", template),
  ]);
  const done = new Set((sent ?? []).map((s) => s.registration_id));
  return ((regs ?? []) as Reg[]).filter((r) => !done.has(r.id));
}

function dayPlus(days: number, now: number) {
  return sastDayKey(new Date(now + days * 86_400_000));
}

export async function runDaily(now = Date.now()) {
  const sb = createAdminClient();
  const report: Record<string, unknown> = {};

  // 1. Waitlist offers nobody took: back to the waitlist, and offer the spot to the next person.
  const { data: lapsed } = await sb.rpc("lapse_waitlist_offers");
  report.offers_lapsed = (lapsed as string[] | null)?.length ?? 0;
  const { data: open } = await sb.from("events").select("id").eq("published", true).gt("starts_at", new Date(now).toISOString());
  let offered = 0;
  for (const e of open ?? []) offered += await offerFreedSpots(e.id);
  report.offers_sent = offered;

  // 2. Reminders 7 days and 1 day before (SAST calendar days).
  const { data: events } = await sb.from("events").select(EVENT_SELECT).eq("published", true).is("status_override", null).gte("ends_at", new Date(now - 3 * 86_400_000).toISOString());
  const counts: Record<string, number> = {};
  for (const ev of (events ?? []) as Ev[]) {
    const startDay = sastDayKey(ev.starts_at);
    for (const days of [7, 1]) {
      if (startDay !== dayPlus(days, now)) continue;
      const template = `reminder_${days}`;
      const list = await recipients(ev.id, template, ["pending", "confirmed"]);
      await each(list, async (r) => {
        const link = await mintBookingLink(r.id, template);
        await sendEmail(r.email!, reminder(ev, r, link, days, ev.what_to_bring ?? []), { template, registrationId: r.id, eventId: ev.id });
      });
      counts[template] = (counts[template] ?? 0) + list.length;
    }
    // 3. The day after it ends: thank you + feedback link.
    if (sastDayKey(ev.ends_at) === dayPlus(-1, now)) {
      const list = await recipients(ev.id, "thank_you", ["confirmed"]);
      await each(list, async (r) => {
        await sendEmail(r.email!, thankYou(ev, r, `${site.url}/events/${ev.slug}/feedback`), { template: "thank_you", registrationId: r.id, eventId: ev.id });
      });
      counts.thank_you = (counts.thank_you ?? 0) + list.length;
    }
  }
  report.emails = counts;

  // 4. POPIA retention: health info 30 days after an event; old bookings anonymised.
  const { data: retention } = await sb.rpc("run_retention");
  report.retention = retention;
  const { data: prayer } = await sb.rpc("run_prayer_retention");
  report.prayer_deleted = prayer;

  // 5. Housekeeping.
  await sb.from("rate_limits").delete().lt("window_start", new Date(now - 2 * 86_400_000).toISOString());
  return report;
}
