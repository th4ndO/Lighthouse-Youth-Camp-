import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pickEvent } from "@/lib/admin/events";
import { EventPicker } from "@/components/admin/event-picker";
import { formatShortDate, formatTime } from "@/lib/utils";
import { AUDIENCE_LABEL } from "./audience";
import { BroadcastForm } from "./broadcast-form";

export const metadata = { title: "Email everyone" };

export default async function BroadcastPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  await requireRole(["admin"]);
  const sb = await createClient();
  const { events, event } = await pickEvent(sb, (await searchParams).event);
  if (!event) return <p className="card max-w-xl">No events yet.</p>;
  const [{ data: regs }, { data: log }] = await Promise.all([
    sb.from("registrations").select("status, email").eq("event_id", event.id).is("anonymised_at", null),
    sb.from("email_broadcasts").select("id, subject, audience, recipients, created_at").eq("event_id", event.id).order("created_at", { ascending: false }).limit(20),
  ]);
  const uniq = (st: string[]) => new Set((regs ?? []).filter((r) => r.email && st.includes(r.status)).map((r) => r.email!.toLowerCase())).size;
  const counts = { confirmed: uniq(["confirmed"]), active: uniq(["pending", "confirmed"]), waitlist: uniq(["waitlist"]) };
  return (
    <div className="max-w-3xl">
      <Link href={`/admin/registrations?event=${event.id}`} className="font-semibold underline">← Registrations</Link>
      <h1 className="mt-3 text-5xl">Email everyone</h1>
      <p className="mt-2">Sends one email to each address in the group (people who share an email get it once). Every send is logged below.</p>
      <div className="mt-4"><EventPicker events={events} current={event.id} action="/admin/registrations/email" /></div>
      <div className="card mt-6"><BroadcastForm key={event.id} eventId={event.id} counts={counts} /></div>
      <section className="mt-8" aria-labelledby="log">
        <h2 id="log" className="text-3xl">Sent before</h2>
        {!log?.length ? <p className="mt-2">Nothing sent for this event yet.</p> : (
          <ul className="mt-3 space-y-2">
            {log.map((b) => (
              <li key={b.id} className="card">
                <p className="font-semibold">{b.subject}</p>
                <p className="text-sm">{formatShortDate(b.created_at)} {formatTime(b.created_at)} · {AUDIENCE_LABEL[b.audience as keyof typeof AUDIENCE_LABEL] ?? b.audience} · {b.recipients} people</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
