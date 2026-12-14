import type { Metadata } from "next";
import Link from "next/link";
import { CalendarPlus, CheckCircle2, Clock, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { YearTag } from "@/components/year-tag";
import { amountDue, getBookingByToken } from "@/lib/data/bookings";
import { formatDateRange, formatRand, formatYear } from "@/lib/format";
import { qrSvg } from "@/lib/qr";
import { isPlaceholder, site } from "@/lib/site";
import { formatShortDate, formatTime } from "@/lib/utils";
import { AcceptOffer, CancelForm, EditDetails, PopForm, ResendConsent } from "./booking-forms";

// Private page: never cached, never indexed. The token in the URL is the key.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My booking", robots: { index: false, follow: false } };

const STATUS: Record<string, { label: string; cls: string }> = {
  confirmed: { label: "Confirmed", cls: "bg-sage-light" },
  pending: { label: "Booked: not confirmed yet", cls: "bg-mustard" },
  waitlist: { label: "On the waitlist", cls: "bg-cream-dark" },
  cancelled: { label: "Cancelled", cls: "bg-cream-dark" },
};
const PAY: Record<string, string> = { unpaid: "Not paid yet", deposit: "Deposit paid", paid: "Paid", waived: "Nothing to pay" };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ new?: string }> }) {
  const { token } = await params;
  const { new: isNew } = await searchParams;
  const b = await getBookingByToken(token);
  if (!b)
    return (
      <div className="mx-auto max-w-xl px-5 py-12">
        <h1 className="text-5xl">Booking not found</h1>
        <p className="mt-3 text-lg">This link doesn&apos;t work any more. It may have been copied wrongly, or the booking is from an old event.</p>
        <Button asChild className="mt-6"><Link href="/booking/lost">Email me a new link</Link></Button>
      </div>
    );

  const ev = b.event;
  const due = amountDue(b);
  const showTicket = b.status === "pending" || b.status === "confirmed";
  const qr = showTicket ? await qrSvg(b.reference) : null;
  const offer = b.status === "pending" && b.waitlist_offer_expires_at;
  const past = Date.parse(ev.ends_at) < Date.now();
  const shareText = `I'm going to ${ev.name} (${formatDateRange(ev.starts_at, ev.ends_at)})! Register here: ${site.url}/events/${ev.slug}`;

  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      {isNew && (
        <div role="status" className="mb-6 rounded-card bg-teal px-5 py-4 text-cream">
          <p className="font-heading text-3xl uppercase text-mustard">{b.status === "waitlist" ? "You're on the waitlist" : "You're registered!"}</p>
          <p className="mt-1">We&apos;ve emailed you this page&apos;s link. Bookmark it: it&apos;s your private booking page.</p>
        </div>
      )}

      <YearTag year={formatYear(ev.starts_at)} prefix={ev.year_tag?.split(" ")[0] ?? "Camp"} size="sm" />
      <h1 className="mt-3 text-5xl">{ev.name}</h1>
      <p className="mt-1 text-lg">{formatDateRange(ev.starts_at, ev.ends_at)}{ev.venue_name && !isPlaceholder(ev.venue_name) ? ` · ${ev.venue_name}` : ""}</p>

      <section className="card mt-6">
        <p className="text-sm font-semibold">Booking for</p>
        <p className="text-2xl font-semibold">{b.first_name} {b.last_name}</p>
        <p className="mt-2">Reference: <strong className="text-xl tracking-wide">{b.reference}</strong></p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
          <span className={`rounded-full px-3 py-1 ${STATUS[b.status].cls}`}>{STATUS[b.status].label}</span>
          {b.status !== "waitlist" && b.status !== "cancelled" && <span className="rounded-full bg-cream-dark px-3 py-1">{PAY[b.payment_status]}</span>}
          {b.checked_in_at && <span className="rounded-full bg-teal px-3 py-1 text-cream">✓ Arrived</span>}
        </div>
      </section>

      {offer && (
        <section className="card mt-4 border-2 border-mustard">
          <h2 className="text-3xl">A spot opened up!</h2>
          <p className="mt-2">It&apos;s held for you until <strong>{formatShortDate(b.waitlist_offer_expires_at!)} {formatTime(b.waitlist_offer_expires_at!)}</strong>.</p>
          <div className="mt-3"><AcceptOffer token={token} /></div>
        </section>
      )}

      {b.status === "cancelled" && (
        <p role="status" className="card mt-4">Your booking is cancelled. If you&apos;ve already paid, contact us about a refund.</p>
      )}

      {b.waitlist_offer_lapsed_at && b.status === "waitlist" && (
        <p className="card mt-4">The spot we offered you wasn&apos;t taken in time, so you&apos;re back on the waitlist. Contact us if you still want to come.</p>
      )}

      {qr && (
        <section className="card mt-4 text-center">
          <h2 className="text-3xl">Your ticket</h2>
          <p className="mt-1">Show this at the gate. A screenshot works too.</p>
          <div className="mx-auto mt-3 w-56 [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label={`QR code for booking ${b.reference}`} dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="mt-2 font-semibold tracking-wider">{b.reference}</p>
        </section>
      )}

      {b.is_minor && b.consent && b.status !== "cancelled" && (
        <section className="card mt-4">
          <h2 className="flex items-center gap-2 text-2xl">
            {b.consent.confirmed_at ? <CheckCircle2 aria-hidden className="size-6" /> : <Clock aria-hidden className="size-6" />} Parent consent
          </h2>
          {b.consent.confirmed_at ? (
            <p className="mt-2">{b.consent.guardian_name} confirmed on {formatShortDate(b.consent.confirmed_at)}. Thank you!</p>
          ) : b.status === "waitlist" ? (
            <p className="mt-2">We&apos;ll ask {b.consent.guardian_name} for consent if a spot opens up.</p>
          ) : (
            <>
              <p className="mt-2">We&apos;re waiting for {b.consent.guardian_name} to confirm. We emailed them a link.</p>
              <div className="mt-3"><ResendConsent token={token} /></div>
            </>
          )}
        </section>
      )}

      {showTicket && ev.price_cents > 0 && b.payment_status !== "waived" && (
        <section className="card mt-4">
          <h2 className="text-3xl">Payment</h2>
          {due > 0 ? (
            <>
              <p className="mt-2">Still to pay: <strong>{formatRand(due)}</strong>{ev.deposit_cents && b.payment_status === "unpaid" ? ` (or a ${formatRand(ev.deposit_cents)} deposit for now)` : ""}</p>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl bg-cream px-4 py-3">
                <dt className="font-semibold">Bank</dt><dd>{site.bank.bankName}</dd>
                <dt className="font-semibold">Account name</dt><dd>{site.bank.accountName}</dd>
                <dt className="font-semibold">Account no.</dt><dd>{site.bank.accountNumber}</dd>
                <dt className="font-semibold">Branch code</dt><dd>{site.bank.branchCode}</dd>
                <dt className="font-semibold">Reference</dt><dd className="font-bold">{b.reference}</dd>
              </dl>
              {ev.allow_pay_at_gate && <p className="mt-2">You can also pay at the gate.</p>}
              {b.pop_file && <p className="mt-3 font-semibold">✓ Proof of payment received. We&apos;ll confirm soon.</p>}
              <PopForm token={token} hasPop={!!b.pop_file} />
            </>
          ) : (
            <p className="mt-2">✓ Paid in full. Thank you!</p>
          )}
        </section>
      )}

      {b.status !== "cancelled" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Button asChild variant="outline">
            <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden /> Share on WhatsApp</a>
          </Button>
          <Button asChild variant="outline">
            <a href={`/events/${ev.slug}/calendar.ics`} download><CalendarPlus aria-hidden /> Add to calendar</a>
          </Button>
        </div>
      )}

      {ev.what_to_bring.length > 0 && b.status !== "cancelled" && (
        <p className="mt-4 text-center"><Link href="/what-to-bring" className="font-semibold underline">Packing checklist</Link></p>
      )}

      {b.status !== "cancelled" && !past && (
        <>
          <details className="card mt-6">
            <summary className="min-h-11 cursor-pointer font-semibold">Update my details</summary>
            <EditDetails token={token} d={{
              phone: b.phone ?? "", email: b.email ?? "", cell_group: b.cell_group ?? "", tshirt_size: b.tshirt_size ?? "M",
              emergency_name: b.emergency_name ?? "", emergency_relation: b.emergency_relation ?? "", emergency_phone: b.emergency_phone ?? "",
            }} />
            <p className="mt-3 text-sm">To change your name, date of birth or health info, please contact us.</p>
          </details>
          <details className="card mt-3">
            <summary className="min-h-11 cursor-pointer font-semibold">Cancel my booking</summary>
            <CancelForm token={token} />
          </details>
        </>
      )}
    </div>
  );
}
