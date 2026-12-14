import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pickEvent } from "@/lib/admin/events";
import { EventPicker } from "@/components/admin/event-picker";
import { loadEventHealth } from "./actions";
import { EventHealth } from "./client";

export const metadata = { title: "Health & dietary" };

export default async function HealthPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const sb = await createClient();
  const { events, event } = await pickEvent(sb, sp.event);
  if (!event) return <p className="card">No events yet.</p>;
  const { data: stats } = await sb.rpc("admin_event_stats", { p_event_id: event.id });
  const s = (stats ?? {}) as { dietary?: Record<string, number>; allergies_count?: number };
  return (
    <div className="max-w-5xl space-y-6">
      <Link href={`/admin/registrations?event=${event.id}`} className="font-semibold underline">← Registrations</Link>
      <h1 className="text-5xl">Health &amp; dietary</h1>
      <EventPicker events={events} current={event.id} action="/admin/registrations/health" />
      <section className="card">
        <h2 className="text-2xl">Kitchen summary</h2>
        <p className="mt-1 text-sm">Counts only, no names. Not logged.</p>
        <p className="mt-3"><strong>{s.allergies_count ?? 0}</strong> people listed allergies.</p>
        {s.dietary && Object.keys(s.dietary).length > 0 ? (
          <ul className="mt-2 list-disc pl-5">{Object.entries(s.dietary).map(([k, n]) => <li key={k}>{k}: {n}</li>)}</ul>
        ) : (
          <p className="mt-2">No dietary requirements given.</p>
        )}
      </section>
      <EventHealth action={loadEventHealth.bind(null, event.id)} eventId={event.id} />
    </div>
  );
}
