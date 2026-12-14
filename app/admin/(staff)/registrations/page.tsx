import Link from "next/link";
import { Download } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pickEvent } from "@/lib/admin/events";
import { EventPicker } from "@/components/admin/event-picker";
import { ActionButton } from "@/components/admin/form";
import { formatRand } from "@/lib/format";
import { formatShortDate } from "@/lib/utils";
import { offerSpotsNow } from "./actions";
import { PAY_LABEL, STATUS_LABEL } from "@/lib/admin/labels";

export const metadata = { title: "Registrations" };


type Row = {
  id: string; reference: string; first_name: string; last_name: string; email: string | null; status: string;
  payment_status: string; amount_paid_cents: number; pop_file: string | null; is_minor: boolean; created_at: string;
  checked_in_at: string | null; waitlist_offer_expires_at: string | null;
  consent: { confirmed_at: string | null }[] | { confirmed_at: string | null } | null;
};

const FILTERS = [
  { value: "", label: "Everyone (not cancelled)" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "waitlist", label: "Waitlist" },
  { value: "cancelled", label: "Cancelled" },
  { value: "pop", label: "Proof of payment to check" },
  { value: "unpaid", label: "Unpaid" },
  { value: "consent", label: "Waiting for parent consent" },
];

export default async function Registrations({ searchParams }: { searchParams: Promise<{ event?: string; q?: string; show?: string }> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const sb = await createClient();
  const { events, event } = await pickEvent(sb, sp.event);
  if (!event) return <p className="card max-w-xl">No events yet. <Link href="/admin/events/new" className="underline">Create one</Link> first.</p>;

  const [{ data: stats }, list] = await Promise.all([
    sb.rpc("admin_event_stats", { p_event_id: event.id }),
    (async () => {
      let q = sb
        .from("registrations")
        .select("id, reference, first_name, last_name, email, status, payment_status, amount_paid_cents, pop_file, is_minor, created_at, checked_in_at, waitlist_offer_expires_at, consent:guardian_consents(confirmed_at)")
        .eq("event_id", event.id)
        .order("created_at", { ascending: true });
      const show = sp.show ?? "";
      if (["pending", "confirmed", "waitlist", "cancelled"].includes(show)) q = q.eq("status", show);
      else q = q.neq("status", "cancelled");
      if (show === "pop") q = q.not("pop_file", "is", null).eq("payment_status", "unpaid");
      if (show === "unpaid") q = q.eq("payment_status", "unpaid").neq("status", "waitlist");
      if (show === "consent") q = q.eq("is_minor", true).neq("status", "waitlist");
      const term = (sp.q ?? "").replace(/[^\p{L}\p{N}@.\- ]/gu, "").trim();
      if (term) q = q.or(`first_name.ilike.%${term}%,last_name.ilike.%${term}%,reference.ilike.%${term}%,email.ilike.%${term}%`);
      return q.limit(1000);
    })(),
  ]);
  let rows = (list.data ?? []) as Row[];
  const consentOf = (r: Row) => (Array.isArray(r.consent) ? r.consent[0] : r.consent);
  if (sp.show === "consent") rows = rows.filter((r) => r.is_minor && consentOf(r) && !consentOf(r)!.confirmed_at);
  const s = (stats ?? {}) as Record<string, number>;
  const now = Date.now();
  const openOffers = rows.filter((r) => r.waitlist_offer_expires_at && Date.parse(r.waitlist_offer_expires_at) > now).length;

  const Stat = ({ label, value, href }: { label: string; value: string | number; href?: string }) => {
    const inner = (
      <>
        <span className="block font-heading text-4xl">{value}</span>
        <span className="text-sm font-semibold">{label}</span>
      </>
    );
    return href ? <Link href={href} className="card block hover:ring-4 hover:ring-mustard">{inner}</Link> : <div className="card">{inner}</div>;
  };
  const base = `/admin/registrations?event=${event.id}`;

  return (
    <div className="max-w-6xl">
      <h1 className="text-5xl">Registrations</h1>
      <div className="mt-4"><EventPicker events={events} current={event.id} action="/admin/registrations" /></div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Registered" value={s.registered ?? 0} href={base} />
        <Stat label="Confirmed" value={s.confirmed ?? 0} href={`${base}&show=confirmed`} />
        <Stat label="Waitlist" value={s.waitlist ?? 0} href={`${base}&show=waitlist`} />
        <Stat label="Paid in" value={s.amount_paid_cents ? formatRand(s.amount_paid_cents) : "R0"} />
        <Stat label="Proof of payment to check" value={s.pop_to_check ?? 0} href={`${base}&show=pop`} />
        <Stat label="Unpaid" value={s.unpaid ?? 0} href={`${base}&show=unpaid`} />
        <Stat label="Missing parent consent" value={s.missing_consent ?? 0} href={`${base}&show=consent`} />
        <Stat label="Arrived" value={s.checked_in ?? 0} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <a href={`/admin/registrations/export?event=${event.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-teal px-4 font-semibold">
          <Download aria-hidden className="size-4" /> Download list (CSV)
        </a>
        <Link href={`/admin/registrations/health?event=${event.id}`} className="inline-flex min-h-11 items-center rounded-full border-2 border-teal px-4 font-semibold">
          Health &amp; dietary info
        </Link>
        <Link href={`/admin/registrations/email?event=${event.id}`} className="inline-flex min-h-11 items-center rounded-full border-2 border-teal px-4 font-semibold">
          Email everyone
        </Link>
        <Link href={`/admin?event=${event.id}`} className="inline-flex min-h-11 items-center rounded-full border-2 border-teal px-4 font-semibold">
          T-shirts &amp; numbers
        </Link>
        {(s.waitlist ?? 0) > 0 && (
          <ActionButton action={offerSpotsNow.bind(null, event.id)} label="Offer free spots to waitlist" confirm="Email the next people on the waitlist if there are free spots?" />
        )}
      </div>
      {openOffers > 0 && <p className="mt-2 text-sm">{openOffers} waitlist offer(s) waiting for an answer.</p>}

      <form action="/admin/registrations" className="mt-6 flex flex-wrap items-end gap-2">
        <input type="hidden" name="event" value={event.id} />
        <label className="block grow sm:grow-0">
          <span className="block font-semibold">Search</span>
          <input name="q" defaultValue={sp.q} placeholder="Name, reference or email" className="mt-1.5 h-12 w-full rounded-xl border-2 border-teal/25 bg-white px-3 sm:w-72" />
        </label>
        <label className="block">
          <span className="block font-semibold">Show</span>
          <select name="show" defaultValue={sp.show ?? ""} className="mt-1.5 h-12 rounded-xl border-2 border-teal/25 bg-white px-3">
            {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </label>
        <button className="h-12 rounded-full bg-teal px-5 font-semibold text-cream">Filter</button>
      </form>

      <p className="mt-4 text-sm font-semibold">{rows.length} {rows.length === 1 ? "person" : "people"}</p>
      {rows.length === 0 ? (
        <p className="card mt-2">Nobody matches.</p>
      ) : (
        <div className="mt-2 overflow-x-auto rounded-2xl bg-white">
          <table className="w-full min-w-[640px] text-left">
            <thead className="border-b-2 border-teal/15 text-sm">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Ref</th>
                <th className="p-3">Status</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Flags</th>
                <th className="p-3">Booked</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const c = consentOf(r);
                return (
                  <tr key={r.id} className="border-b border-teal/10 last:border-0">
                    <td className="p-3">
                      <Link href={`/admin/registrations/${r.id}`} className="font-semibold underline">{r.first_name} {r.last_name}</Link>
                    </td>
                    <td className="p-3 font-mono text-sm">{r.reference}</td>
                    <td className="p-3">{STATUS_LABEL[r.status]}</td>
                    <td className="p-3">{PAY_LABEL[r.payment_status]}{r.amount_paid_cents > 0 && r.payment_status !== "paid" ? ` (${formatRand(r.amount_paid_cents)})` : ""}</td>
                    <td className="p-3 text-sm">
                      {[
                        r.pop_file && r.payment_status === "unpaid" && "POP to check",
                        r.is_minor && (c?.confirmed_at ? "Under 18 ✓" : "Needs consent"),
                        r.checked_in_at && "Arrived",
                        r.waitlist_offer_expires_at && Date.parse(r.waitlist_offer_expires_at) > now && "Offer sent",
                      ].filter(Boolean).join(" · ")}
                    </td>
                    <td className="p-3 text-sm">{formatShortDate(r.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
