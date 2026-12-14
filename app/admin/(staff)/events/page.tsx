import Link from "next/link";
import { Plus } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateRange } from "@/lib/format";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Events" };

export default async function AdminEvents({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireRole(["admin"]);
  const { deleted } = await searchParams;
  const sb = await createClient();
  const { data: events } = await sb
    .from("events")
    .select("id, name, slug, starts_at, ends_at, published, capacity, status_override")
    .order("starts_at", { ascending: false });
  const ids = (events ?? []).map((e) => e.id);
  const { data: taken } = ids.length ? await sb.rpc("event_spots_taken", { p_event_ids: ids }) : { data: [] };
  const spots = new Map<string, number>((taken ?? []).map((t: { event_id: string; taken: number }) => [t.event_id, Number(t.taken)]));
  const now = Date.now();

  return (
    <div className="max-w-4xl">
      {deleted && <p role="status" className="mb-4 rounded-xl bg-sage px-4 py-3 font-semibold">✓ Event deleted.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl">Events</h1>
        <Button asChild><Link href="/admin/events/new"><Plus aria-hidden /> New event</Link></Button>
      </div>
      {!events?.length ? (
        <p className="card mt-6">No events yet. Create your first one.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/events/${e.id}`} className="card block hover:ring-4 hover:ring-mustard">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-xl font-semibold">{e.name}</span>
                  <span className="flex gap-2 text-sm font-semibold">
                    {Date.parse(e.ends_at) < now && <span className="rounded-full bg-cream-dark px-3 py-1">Past</span>}
                    {e.status_override && <span className="rounded-full bg-mustard px-3 py-1 capitalize">{e.status_override}</span>}
                    <span className={`rounded-full px-3 py-1 ${e.published ? "bg-teal text-cream" : "bg-cream-dark"}`}>{e.published ? "Published" : "Draft"}</span>
                  </span>
                </div>
                <p className="mt-1">{formatDateRange(e.starts_at, e.ends_at)}</p>
                <p className="text-sm">{spots.get(e.id) ?? 0} booked{e.capacity != null ? ` of ${e.capacity}` : ""}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
