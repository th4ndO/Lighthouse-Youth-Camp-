import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pickEvent } from "@/lib/admin/events";
import { EventPicker } from "@/components/admin/event-picker";
import { formatShortDate } from "@/lib/utils";

export const metadata = { title: "Feedback" };

export default async function FeedbackAdmin({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  await requireRole(["admin"]);
  const sb = await createClient();
  const { events, event } = await pickEvent(sb, (await searchParams).event);
  if (!event) return <p className="card max-w-xl">No events yet.</p>;
  const { data } = await sb.from("feedback").select("id, rating, highlight, improve, come_back, created_at").eq("event_id", event.id).order("created_at", { ascending: false });
  const rows = data ?? [];
  const n = rows.length;
  const avg = n ? rows.reduce((a, r) => a + r.rating, 0) / n : 0;
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, c: rows.filter((r) => r.rating === s).length }));
  const again = (k: string) => rows.filter((r) => r.come_back === k).length;
  return (
    <div className="max-w-3xl">
      <h1 className="text-5xl">Feedback</h1>
      <p className="mt-2">Anonymous. Campers get the link in the thank-you email the day after the event (it&apos;s also at /events/&lt;event&gt;/feedback).</p>
      <div className="mt-4"><EventPicker events={events} current={event.id} action="/admin/feedback" /></div>
      {n === 0 ? (
        <p className="card mt-6">No feedback for this event yet.</p>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="card"><p className="text-sm font-semibold uppercase">Responses</p><p className="text-4xl font-bold">{n}</p></div>
            <div className="card"><p className="text-sm font-semibold uppercase">Average</p><p className="text-4xl font-bold">{avg.toFixed(1)} / 5</p></div>
            <div className="card"><p className="text-sm font-semibold uppercase">Would come again</p><p className="text-lg"><strong>{again("yes")}</strong> yes · {again("maybe")} maybe · {again("no")} no</p></div>
          </div>
          <ul className="card mt-3 space-y-1">
            {dist.map((d) => <li key={d.s}>{d.s} stars: <strong>{d.c}</strong></li>)}
          </ul>
          <ul className="mt-6 space-y-3">
            {rows.filter((r) => r.highlight || r.improve).map((r) => (
              <li key={r.id} className="card">
                <p className="text-sm font-semibold uppercase tracking-widest">{r.rating}/5 · {formatShortDate(r.created_at)}</p>
                {r.highlight && <p className="mt-1"><strong>Highlight:</strong> {r.highlight}</p>}
                {r.improve && <p className="mt-1"><strong>Do better:</strong> {r.improve}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
