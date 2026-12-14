import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent, getSessionsForEvent, getSpeakers, usingSampleData } from "@/lib/data/public";
import { ProgrammeView } from "@/components/programme/programme-view";
import { PageHeader } from "@/components/content/page-header";
import { formatDateRange } from "@/lib/format";
import { eventDayOptions } from "@/lib/admin/days";
import { formatShortDate } from "@/lib/utils";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  return { title: event ? `Programme: ${event.name}` : "Programme" };
}

export default async function ProgrammePage({ params }: { params: Promise<{ slug: string }> }) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  const [sessions, speakers] = await Promise.all([getSessionsForEvent(event.id), getSpeakers()]);
  const renderedAt = Date.now();

  return (
    <>
      <PageHeader title="Programme" crumbs={[{ href: "/events", label: "Events" }, { href: `/events/${event.slug}`, label: event.name }]} intro={`${event.name} · ${formatDateRange(event.starts_at, event.ends_at)}`} />
      <div className="mx-auto max-w-2xl px-5 py-8">
        {sessions.length === 0 ? (
          <p className="card">The programme hasn&apos;t been published yet. Check back closer to the time.</p>
        ) : (
          <ProgrammeView
            eventId={event.id}
            eventSlug={event.slug}
            initial={sessions}
            speakers={speakers.map((s) => ({ id: s.id, name: s.name, slug: s.slug }))}
            days={eventDayOptions(event.starts_at, event.ends_at).map((d) => ({ key: d.key, label: d.label, short: formatShortDate(d.iso) }))}
            renderedAt={renderedAt}
            live={!usingSampleData}
          />
        )}
        <p className="mt-6">
          <Link href={`/events/${event.slug}`} className="font-semibold underline">← {event.name}</Link>
        </p>
      </div>
    </>
  );
}
