import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/admin/form";
import type { CampEvent } from "@/lib/data/types";
import { formatDateRange } from "@/lib/format";
import { EventForm } from "../event-form";
import { deleteEvent, duplicateEvent, saveEvent, setPublished } from "../actions";

export const metadata = { title: "Edit event" };

export default async function EditEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireRole(["admin"]);
  const { id } = await params;
  const { created } = await searchParams;
  const sb = await createClient();
  const { data } = await sb.from("events").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const ev = data as CampEvent & { ref_prefix: string };

  return (
    <div className="max-w-3xl">
      <Link href="/admin/events" className="font-semibold underline">← Events</Link>
      {created && <p role="status" className="mt-4 rounded-xl bg-sage px-4 py-3 font-semibold">✓ Event created. It&apos;s a draft until you publish it.</p>}
      <h1 className="mt-2 text-5xl">{ev.name}</h1>
      <p className="mt-1">{formatDateRange(ev.starts_at, ev.ends_at)} · {ev.published ? "Published" : "Draft"}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {ev.published && (
          <Link href={`/events/${ev.slug}`} className="inline-flex min-h-11 items-center rounded-full border-2 border-teal px-4 font-semibold">
            View on site
          </Link>
        )}
        <Link href={`/admin/registrations?event=${ev.id}`} className="inline-flex min-h-11 items-center rounded-full border-2 border-teal px-4 font-semibold">
          Registrations
        </Link>
        <Link href={`/admin/programme?event=${ev.id}`} className="inline-flex min-h-11 items-center rounded-full border-2 border-teal px-4 font-semibold">
          Programme
        </Link>
        <ActionButton
          action={setPublished.bind(null, ev.id, !ev.published)}
          label={ev.published ? "Unpublish" : "Publish"}
          variant={ev.published ? "outline" : "secondary"}
          confirm={ev.published ? "Hide this event from the public site?" : undefined}
        />
        <ActionButton action={duplicateEvent.bind(null, ev.id)} label="Duplicate" pendingLabel="Copying…" />
        <ActionButton action={deleteEvent.bind(null, ev.id)} label="Delete" variant="ghost" confirm="Delete this event for good? This can't be undone." />
      </div>
      <div className="mt-8">
        <EventForm event={ev} action={saveEvent.bind(null, ev.id)} />
      </div>
    </div>
  );
}
