import { getEvent, getEvents } from "@/lib/data/public";
import { buildIcs } from "@/lib/events/ics";
import { isPlaceholder, site } from "@/lib/site";

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getEvents()).map((e) => ({ slug: e.slug }));
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) return new Response("Not found", { status: 404 });
  const location = [event.venue_name, event.venue_address].filter((v) => v && !isPlaceholder(v)).join(", ");
  const body = buildIcs({
    uid: `${event.id}@lighthouseyouthcamp`,
    title: event.name,
    start: event.starts_at,
    end: event.ends_at,
    location: location || null,
    description: `${event.theme ?? ""}\n${site.url}/events/${event.slug}`.trim(),
    url: `${site.url}/events/${event.slug}`,
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}.ics"`,
    },
  });
}
