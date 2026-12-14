import Link from "next/link";
import { Plus } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pickEvent } from "@/lib/admin/events";
import { EventPicker } from "@/components/admin/event-picker";
import { ActionButton } from "@/components/admin/form";
import { Button } from "@/components/ui/button";
import { eventDayOptions } from "@/lib/admin/days";
import { sastDayKey } from "@/lib/programme";
import { clearUpdatedBadges, deleteSession, reorderDay } from "./actions";
import { DayList } from "./day-list";

export const metadata = { title: "Programme" };

export default async function ProgrammeBuilder({ searchParams }: { searchParams: Promise<{ event?: string; saved?: string }> }) {
  await requireRole(["admin", "editor"]);
  const sp = await searchParams;
  const sb = await createClient();
  const { events, event } = await pickEvent(sb, sp.event);
  if (!event) return <p className="card max-w-xl">No events yet.</p>;
  const [{ data: sessions }, { data: speakers }, { data: ev }] = await Promise.all([
    sb.from("sessions").select("id, starts_at, ends_at, title, type, speaker_id, venue, is_updated").eq("event_id", event.id).order("starts_at"),
    sb.from("speakers").select("id, name"),
    sb.from("events").select("slug, published").eq("id", event.id).single(),
  ]);
  const speakerName = new Map((speakers ?? []).map((s) => [s.id, s.name]));
  const days = eventDayOptions(event.starts_at, event.ends_at);
  const items = (sessions ?? []).map((s) => ({ ...s, speaker: s.speaker_id ? speakerName.get(s.speaker_id) ?? null : null }));
  const outside = items.filter((s) => !days.some((d) => d.key === sastDayKey(s.starts_at)));
  const anyUpdated = items.some((s) => s.is_updated);

  return (
    <div className="max-w-3xl">
      {sp.saved && <p role="status" className="mb-4 rounded-xl bg-sage px-4 py-3 font-semibold">✓ Saved. It&apos;s live on the programme now.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl">Programme</h1>
        <Button asChild><Link href={`/admin/programme/new?event=${event.id}`}><Plus aria-hidden /> Add session</Link></Button>
      </div>
      <div className="mt-4"><EventPicker events={events} current={event.id} action="/admin/programme" /></div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {ev?.published && (
          <Link href={`/events/${ev.slug}/programme`} className="inline-flex min-h-11 items-center rounded-full border-2 border-teal px-4 font-semibold">View live programme</Link>
        )}
        {anyUpdated && <ActionButton action={clearUpdatedBadges.bind(null, event.id)} label='Clear "Updated" badges' />}
      </div>
      <p className="mt-4 text-sm">
        Move sessions with the arrows (or drag them on a computer). The day keeps its start time and breaks; each session keeps its length.
        Parallel sessions that start together move as a group.
      </p>

      {days.map((d) => {
        const list = items.filter((s) => sastDayKey(s.starts_at) === d.key);
        return (
          <section key={d.key} className="mt-8" aria-labelledby={`day-${d.key}`}>
            <div className="flex items-center justify-between gap-2">
              <h2 id={`day-${d.key}`} className="text-3xl">{d.label}</h2>
              <Link href={`/admin/programme/new?event=${event.id}&day=${d.key}`} className="inline-flex min-h-11 items-center font-semibold underline">+ Add</Link>
            </div>
            {list.length ? (
              <div className="mt-3">
                <DayList items={list} reorder={reorderDay.bind(null, event.id)} remove={deleteSession.bind(null, event.id)} />
              </div>
            ) : (
              <p className="card mt-3">Nothing yet.</p>
            )}
          </section>
        );
      })}
      {outside.length > 0 && (
        <section className="mt-8 card">
          <h2 className="text-2xl">Outside the event dates</h2>
          <p>These sessions don&apos;t fall on the event&apos;s days (the dates may have changed). Edit them to move them.</p>
          <ul className="mt-2 list-disc pl-5">
            {outside.map((s) => <li key={s.id}><Link href={`/admin/programme/${s.id}`} className="underline">{s.title}</Link></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
