import Link from "next/link";
import { requireRole, ROLE_LABELS } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pickEvent } from "@/lib/admin/events";
import { EventPicker } from "@/components/admin/event-picker";
import { GENDER_LABEL } from "@/lib/admin/labels";
import { formatDateRange, formatRand } from "@/lib/format";

export const metadata = { title: "Dashboard" };

const TSHIRT_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "Not given"];

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ error?: string; event?: string }> }) {
  const staff = await requireRole(["admin", "editor", "checkin"]);
  const sp = await searchParams;
  const sb = await createClient();
  const { events, event } = await pickEvent(sb, sp.event);
  const stats = staff.role === "admin" && event ? ((await sb.rpc("admin_event_stats", { p_event_id: event.id })).data as Record<string, number> & { tshirts: Record<string, number>; genders: Record<string, number> }) : null;

  const shortcuts: Record<string, { href: string; label: string }[]> = {
    admin: [
      { href: "/admin/registrations?show=pop", label: "Check proofs of payment" },
      { href: "/admin/check-in", label: "Open check-in" },
      { href: "/admin/news/announcements", label: "Post an announcement" },
    ],
    editor: [
      { href: "/admin/programme", label: "Edit the programme" },
      { href: "/admin/news/new", label: "Write a news post" },
      { href: "/admin/news/announcements", label: "Post an announcement" },
    ],
    checkin: [{ href: "/admin/check-in", label: "Open check-in" }],
  };

  return (
    <div className="max-w-5xl">
      {sp.error === "forbidden" && (
        <p role="alert" className="mb-6 rounded-xl bg-mustard/40 px-4 py-3 font-semibold">That section isn&apos;t available for your role.</p>
      )}
      <h1 className="text-5xl">Hi {staff.name?.split(" ")[0] ?? "there"}</h1>
      <p className="mt-2 text-lg">You&apos;re signed in as <strong>{ROLE_LABELS[staff.role]}</strong>.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {shortcuts[staff.role].map((s) => (
          <Link key={s.href} href={s.href} className="inline-flex min-h-11 items-center rounded-full bg-teal px-4 font-semibold text-cream">{s.label}</Link>
        ))}
      </div>

      {stats && event && (
        <section className="mt-8 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-3xl">{event.name}</h2>
              <p>{formatDateRange(event.starts_at, event.ends_at)}</p>
            </div>
            {events.length > 1 && <EventPicker events={events} current={event.id} action="/admin" />}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Registered", stats.registered],
              ["Confirmed", stats.confirmed],
              ["Waitlist", stats.waitlist],
              ["Paid in", stats.amount_paid_cents ? formatRand(stats.amount_paid_cents) : "R0"],
              ["Paid in full", stats.paid],
              ["Deposit only", stats.deposit],
              ["Unpaid", stats.unpaid],
              ["Missing consent", stats.missing_consent],
            ].map(([k, v]) => (
              <div key={k as string} className="card">
                <span className="block font-heading text-4xl">{v ?? 0}</span>
                <span className="text-sm font-semibold">{k}</span>
              </div>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="card">
              <h3 className="text-2xl">T-shirt sizes</h3>
              <table className="mt-2 w-full max-w-xs">
                <tbody>
                  {TSHIRT_ORDER.filter((k) => stats.tshirts?.[k]).map((k) => (
                    <tr key={k} className="border-b border-teal/10 last:border-0"><td className="py-1">{k}</td><td className="py-1 text-right font-semibold">{stats.tshirts[k]}</td></tr>
                  ))}
                </tbody>
              </table>
              {!Object.keys(stats.tshirts ?? {}).length && <p className="mt-2">None yet.</p>}
            </div>
            <div className="card">
              <h3 className="text-2xl">Campers</h3>
              <ul className="mt-2 space-y-1">
                {Object.entries(stats.genders ?? {}).map(([k, n]) => <li key={k}>{GENDER_LABEL[k] ?? k}: <strong>{n}</strong></li>)}
                <li>Under 18: <strong>{stats.minors ?? 0}</strong></li>
                <li>Arrived: <strong>{stats.checked_in ?? 0}</strong></li>
              </ul>
              <Link href={`/admin/registrations/health?event=${event.id}`} className="mt-3 inline-block font-semibold underline">Dietary and health →</Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
