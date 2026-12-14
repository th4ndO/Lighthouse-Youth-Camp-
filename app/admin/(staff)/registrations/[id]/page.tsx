import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionButton, AdminForm, Area, Check, Input, Select } from "@/components/admin/form";
import { centsToRand } from "@/lib/admin/datetime";
import { GENDER_LABEL, PAY_LABEL, STATUS_LABEL } from "@/lib/admin/labels";
import { formatRand } from "@/lib/format";
import { formatShortDate, formatTime } from "@/lib/utils";
import { ageOn } from "@/lib/events/status";
import { cancelRegistration, confirmConsentOnPaper, emailBookingLink, recordPayment, resendConsentEmail, saveNotes, viewHealth } from "../actions";
import { HealthViewer } from "./client";

export const metadata = { title: "Registration" };

const when = (d: string) => `${formatShortDate(d)} ${d.slice(0, 4)}, ${formatTime(d)}`;

export default async function RegistrationDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cancelled?: string }> }) {
  await requireRole(["admin"]);
  const { id } = await params;
  const { cancelled } = await searchParams;
  const sb = await createClient();
  const { data: r } = await sb
    .from("registrations")
    .select("*, event:events(id, name, starts_at, price_cents, deposit_cents), consent:guardian_consents(*)")
    .eq("id", id)
    .maybeSingle();
  if (!r) notFound();
  const ev = r.event as { id: string; name: string; starts_at: string; price_cents: number; deposit_cents: number | null };
  const consent = (Array.isArray(r.consent) ? r.consent[0] : r.consent) as
    | { guardian_name: string; guardian_phone: string; guardian_email: string; consent_media: boolean; confirmed_at: string | null }
    | null;
  const pop = r.pop_file ? (await sb.storage.from("proof-of-payment").createSignedUrl(r.pop_file, 600)).data?.signedUrl : null;
  const { data: emails } = await sb.from("email_outbox").select("id, template, subject, status, created_at").eq("registration_id", id).order("created_at", { ascending: false }).limit(20);
  const due = r.payment_status === "paid" || r.payment_status === "waived" ? 0 : Math.max(0, ev.price_cents - r.amount_paid_cents);
  const anonymised = !!r.anonymised_at;

  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
    <div className="contents">
      <dt className="font-semibold">{k}</dt>
      <dd>{v || "–"}</dd>
    </div>
  );

  return (
    <div className="max-w-3xl space-y-5">
      <Link href={`/admin/registrations?event=${ev.id}`} className="font-semibold underline">← {ev.name}</Link>
      {cancelled !== undefined && (
        <p role="status" className="rounded-xl bg-sage px-4 py-3 font-semibold">
          ✓ Cancelled.{Number(cancelled) > 0 ? ` Offered the spot to ${cancelled} person(s) on the waitlist.` : ""}
        </p>
      )}
      <div>
        <h1 className="text-5xl">{r.first_name} {r.last_name}</h1>
        <p className="mt-1 text-lg">
          <span className="font-mono">{r.reference}</span> · {STATUS_LABEL[r.status]} · {PAY_LABEL[r.payment_status]}
          {r.checked_in_at && ` · Arrived ${when(r.checked_in_at)}`}
        </p>
        {anonymised && <p className="mt-2 font-semibold">Personal details were removed under the data-retention policy.</p>}
      </div>

      <section className="card">
        <h2 className="text-2xl">Details</h2>
        <dl className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-[180px_1fr]">
          <Row k="Age at event" v={`${ageOn(r.dob, ev.starts_at)}${r.is_minor ? " (under 18)" : ""}`} />
          <Row k="Gender" v={r.gender ? GENDER_LABEL[r.gender] : null} />
          <Row k="Phone" v={r.phone && <a href={`tel:${r.phone}`} className="underline">{r.phone}</a>} />
          <Row k="Email" v={r.email && <a href={`mailto:${r.email}`} className="underline">{r.email}</a>} />
          <Row k="Home church" v={r.home_church} />
          <Row k="Cell group" v={r.cell_group} />
          <Row k="T-shirt" v={r.tshirt_size} />
          <Row k="Emergency contact" v={r.emergency_name && <>{r.emergency_name} ({r.emergency_relation}) · <a href={`tel:${r.emergency_phone}`} className="underline">{r.emergency_phone}</a></>} />
          <Row k="Registered" v={when(r.created_at)} />
          {r.cancelled_at && <Row k="Cancelled" v={when(r.cancelled_at)} />}
          {r.waitlist_offer_expires_at && <Row k="Waitlist offer until" v={when(r.waitlist_offer_expires_at)} />}
        </dl>
        {!anonymised && r.status !== "cancelled" && r.email && (
          <div className="mt-4"><ActionButton action={emailBookingLink.bind(null, r.id)} label="Email them their booking link" /></div>
        )}
      </section>

      <section className="card space-y-4">
        <h2 className="text-2xl">Payment</h2>
        <p>
          Price {ev.price_cents ? formatRand(ev.price_cents) : "free"}{ev.deposit_cents ? `, deposit ${formatRand(ev.deposit_cents)}` : ""}. Received {r.amount_paid_cents ? formatRand(r.amount_paid_cents) : "nothing yet"}.{" "}
          {due > 0 && <strong>Still due: {formatRand(due)}</strong>}
        </p>
        {pop ? (
          <p><a href={pop} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Open proof of payment</a> <span className="text-sm">(link works for 10 minutes)</span></p>
        ) : (
          <p className="text-sm">No proof of payment uploaded.</p>
        )}
        {r.status !== "cancelled" && !anonymised && (
          <AdminForm action={recordPayment.bind(null, r.id)} submitLabel="Save payment">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                name="payment_status"
                label="Payment status"
                defaultValue={r.payment_status}
                options={[
                  { value: "unpaid", label: "Unpaid" },
                  { value: "deposit", label: "Deposit paid" },
                  { value: "paid", label: "Paid in full" },
                  { value: "waived", label: "Free / waived" },
                ]}
              />
              <Input name="amount" label="Total received (R)" inputMode="decimal" optional hint="Blank = full price when Paid" defaultValue={r.amount_paid_cents ? centsToRand(r.amount_paid_cents) : ""} />
            </div>
            <Check name="notify" label="Email them that payment was received" defaultChecked />
          </AdminForm>
        )}
      </section>

      {consent && (
        <section className="card space-y-3">
          <h2 className="text-2xl">Parent / guardian</h2>
          <p>
            {consent.guardian_name} · <a href={`tel:${consent.guardian_phone}`} className="underline">{consent.guardian_phone}</a> ·{" "}
            <a href={`mailto:${consent.guardian_email}`} className="underline">{consent.guardian_email}</a>
          </p>
          {consent.confirmed_at ? (
            <p className="font-semibold">✓ Consent confirmed {when(consent.confirmed_at)}. Photos: {consent.consent_media ? "allowed" : "NOT allowed"}.</p>
          ) : (
            <>
              <p className="font-semibold">Waiting for the parent to confirm.</p>
              {r.status !== "waitlist" && r.status !== "cancelled" && <ActionButton action={resendConsentEmail.bind(null, r.id)} label="Resend consent email" />}
              <details className="rounded-xl border-2 border-teal/15 p-3">
                <summary className="min-h-11 cursor-pointer font-semibold">Parent signed a paper form instead</summary>
                <AdminForm action={confirmConsentOnPaper.bind(null, r.id)} submitLabel="Record consent" className="mt-3">
                  <Check name="seen" label="I have the signed paper form (attend, medical treatment, code of conduct)" />
                  <Check name="media" label="The parent allowed photos and videos" />
                </AdminForm>
              </details>
            </>
          )}
        </section>
      )}

      {!anonymised && (
        <section className="card space-y-3">
          <h2 className="text-2xl">Health info</h2>
          <HealthViewer action={viewHealth.bind(null, r.id)} />
        </section>
      )}

      <section className="card">
        <h2 className="text-2xl">Team notes</h2>
        <AdminForm action={saveNotes.bind(null, r.id)} submitLabel="Save notes" className="mt-3">
          <Area name="admin_notes" label="Notes" hint="Only admins see these. Don't put medical details here." defaultValue={r.admin_notes} rows={3} maxLength={2000} />
        </AdminForm>
      </section>

      {!!emails?.length && (
        <section className="card">
          <h2 className="text-2xl">Emails</h2>
          <ul className="mt-3 space-y-1">
            {emails.map((e) => (
              <li key={e.id}>
                <Link href={`/admin/emails/${e.id}`} className="underline">{e.subject}</Link> <span className="text-sm">· {when(e.created_at)} · {e.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.status !== "cancelled" && !anonymised && (
        <section className="card">
          <h2 className="text-2xl">Cancel</h2>
          <p className="mt-1">Cancelling frees the spot and offers it to the next person on the waitlist. Refunds are handled separately.</p>
          <div className="mt-3"><ActionButton action={cancelRegistration.bind(null, r.id)} label="Cancel this registration" confirm={`Cancel ${r.first_name}'s registration?`} /></div>
        </section>
      )}
    </div>
  );
}
