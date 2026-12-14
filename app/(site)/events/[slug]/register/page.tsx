import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent, usingSampleData } from "@/lib/data/public";
import { canRegister, getRegState, REG_STATE_LABELS } from "@/lib/events/status";
import { formatDateRange } from "@/lib/format";
import { site } from "@/lib/site";
import { turnstileSiteKey } from "@/lib/turnstile";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Register", robots: { index: false } };

export default async function RegisterPage({ params }: { params: Promise<{ slug: string }> }) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  const state = getRegState(event, event.spotsTaken);

  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <Link href={`/events/${event.slug}`} className="inline-flex min-h-11 items-center font-semibold underline">
        ← {event.name}
      </Link>
      <h1 className="mt-3 text-5xl">Register</h1>
      <p className="mt-2 text-lg">{formatDateRange(event.starts_at, event.ends_at)}</p>
      {usingSampleData && (
        <p className="mt-4 rounded-xl bg-mustard px-4 py-3 font-semibold">
          Preview mode: you can try the whole form, but nothing is saved or sent.
        </p>
      )}
      {canRegister(state) ? (
        <RegisterForm
          event={{
            slug: event.slug,
            name: event.name,
            starts_at: event.starts_at,
            price_cents: event.price_cents,
            deposit_cents: event.deposit_cents,
            allow_pay_at_gate: event.allow_pay_at_gate,
            included: event.included,
            full: state === "full",
          }}
          church={site.church}
          bank={site.bank}
          turnstileSiteKey={turnstileSiteKey}
        />
      ) : (
        <p className="mt-8 rounded-card bg-cream-dark px-5 py-4 text-lg font-semibold">{REG_STATE_LABELS[state]}</p>
      )}
    </div>
  );
}
