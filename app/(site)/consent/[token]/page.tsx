import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getConsentByToken } from "@/lib/data/bookings";
import { ageOn } from "@/lib/events/status";
import { formatDateRange } from "@/lib/format";
import { formatShortDate } from "@/lib/utils";
import { ConsentForm } from "./consent-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Parent consent", robots: { index: false, follow: false } };

export default async function ConsentPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const c = await getConsentByToken(token);
  if (!c) notFound();
  const r = c.registration;
  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <h1 className="text-5xl">Parent consent</h1>
      <p className="mt-3 text-lg">
        Hi {c.guardian_name}. <strong>{r.first_name} {r.last_name}</strong> (age {ageOn(r.dob, r.event.starts_at)} at camp) registered for{" "}
        <Link href={`/events/${r.event.slug}`} className="font-semibold underline">{r.event.name}</Link>, {formatDateRange(r.event.starts_at, r.event.ends_at)}.
      </p>
      {c.confirmed_at && <p className="mt-4 rounded-xl bg-sage-light px-4 py-3 font-semibold">✓ You confirmed on {formatShortDate(c.confirmed_at)}. You can change the photo answer below.</p>}
      <p className="mt-4">Please read and tick each one. See <Link href="/parents" className="font-semibold underline">For parents</Link> for how we look after campers.</p>
      <ConsentForm token={token} eventName={r.event.name} childName={r.first_name} media={c.consent_media} confirmed={!!c.confirmed_at} />
    </div>
  );
}
