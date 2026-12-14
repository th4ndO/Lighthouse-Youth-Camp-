import { EventCard } from "@/components/events/event-card";
import { PageHeader } from "@/components/content/page-header";
import { getEventGroups } from "@/lib/data/public";

export const metadata = { title: "Events", description: "Upcoming camps, conferences and retreats from Lighthouse Youth Camp." };

export default async function EventsPage() {
  const { upcoming, past } = await getEventGroups();
  return (
    <>
      <PageHeader title="Events" intro="Camps, conferences and weekends away. Pick one and bring a friend." />
      <div className="mx-auto max-w-6xl px-5 pb-16">
        <section aria-labelledby="upcoming">
          <h2 id="upcoming" className="text-4xl">Coming up</h2>
          {upcoming.length ? (
            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          ) : (
            <p className="mt-4 text-lg">New dates are coming soon. Check the news for updates.</p>
          )}
        </section>
        {past.length > 0 && (
          <section aria-labelledby="past" className="mt-14">
            <h2 id="past" className="text-4xl">Past events</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {past.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
