import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, CalendarPlus, Clock, MapPin, Users, Wallet } from "lucide-react";
import { YearTag } from "@/components/year-tag";
import { Button } from "@/components/ui/button";
import { Placeholder } from "@/components/content/page-header";
import { RegisterCta } from "@/components/events/register-cta";
import { StatusBadge } from "@/components/events/status-badge";
import { getEvent, getEvents, getSessionsForEvent, getSpeakers } from "@/lib/data/public";
import { EVENT_TYPE_LABELS, SESSION_TYPE_LABELS } from "@/lib/data/types";
import { getRegState, spotsLeft } from "@/lib/events/status";
import { ageRange, formatDateRange, formatRand, formatYear, groupByDay } from "@/lib/format";
import { formatShortDate, formatTime } from "@/lib/utils";
import { isPlaceholder } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getEvents()).map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  if (!event) return {};
  const description = `${formatDateRange(event.starts_at, event.ends_at)}${event.venue_name && !isPlaceholder(event.venue_name) ? ` · ${event.venue_name}` : ""}. ${event.theme ?? ""}`.trim();
  return { title: event.name, description, openGraph: { title: event.name, description } };
}

/** Shows a value, or highlights it if it's still a [PLACEHOLDER]. */
function V({ children }: { children: string }) {
  return isPlaceholder(children) ? <Placeholder>{children}</Placeholder> : <>{children}</>;
}

export default async function EventPage({ params }: Props) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  const [sessions, speakers] = await Promise.all([getSessionsForEvent(event.id), getSpeakers()]);
  const state = getRegState(event, event.spotsTaken);
  const left = spotsLeft(event.capacity, event.spotsTaken);
  const eventSpeakers = speakers.filter((s) => sessions.some((x) => x.speaker_id === s.id));
  const days = groupByDay(sessions);
  const ages = ageRange(event.age_min, event.age_max);
  const isPast = state === "past";

  return (
    <article>
      <header className="bg-teal text-cream">
        <div className="mx-auto max-w-4xl px-5 py-12 text-center">
          <YearTag year={formatYear(event.starts_at)} prefix={event.year_tag?.split(" ")[0] ?? "Camp"} />
          <h1 className="mt-6 text-5xl text-coral sm:text-6xl">{event.name}</h1>
          {event.theme && <p className="mt-3 font-semibold uppercase tracking-[0.2em] text-mustard"><V>{event.theme}</V></p>}
          <p className="mt-4 text-lg">{EVENT_TYPE_LABELS[event.type]} · {formatDateRange(event.starts_at, event.ends_at)}</p>
          <StatusBadge state={state} className="mt-4" />
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-8 px-5 py-10 lg:grid-cols-[1fr_320px]">
        <div className="space-y-12">
          {/* Key facts */}
          <section aria-labelledby="details">
            <h2 id="details" className="text-4xl">The details</h2>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="card">
                <dt className="flex items-center gap-2 font-semibold"><CalendarDays aria-hidden className="size-5" /> When</dt>
                <dd className="mt-1">
                  {formatShortDate(event.starts_at)} {formatTime(event.starts_at)} – {formatShortDate(event.ends_at)} {formatTime(event.ends_at)}
                </dd>
              </div>
              <div className="card">
                <dt className="flex items-center gap-2 font-semibold"><MapPin aria-hidden className="size-5" /> Where</dt>
                <dd className="mt-1">
                  {event.venue_name ? <V>{event.venue_name}</V> : <Placeholder>[VENUE]</Placeholder>}
                  {event.venue_address && <span className="block"><V>{event.venue_address}</V></span>}
                  {event.map_url && (
                    <a href={event.map_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold underline">
                      Open in Maps
                    </a>
                  )}
                </dd>
              </div>
              <div className="card">
                <dt className="flex items-center gap-2 font-semibold"><Wallet aria-hidden className="size-5" /> Cost</dt>
                <dd className="mt-1">
                  {event.price_cents === 0 && event.name.startsWith("SAMPLE") ? <Placeholder>[COST]</Placeholder> : formatRand(event.price_cents)}
                  {event.deposit_cents ? <span className="block">Deposit {formatRand(event.deposit_cents)} to secure your spot</span> : null}
                  {event.allow_pay_at_gate && <span className="block">You can pay at the gate</span>}
                  <span className="block text-sm">Included: <Placeholder>[WHAT&apos;S INCLUDED]</Placeholder></span>
                </dd>
              </div>
              <div className="card">
                <dt className="flex items-center gap-2 font-semibold"><Users aria-hidden className="size-5" /> Who</dt>
                <dd className="mt-1">
                  {ages ?? "Everyone welcome"}
                  {left !== null && !isPast && <span className="block">{left === 0 ? "Full: join the waitlist" : `${left} of ${event.capacity} spots left`}</span>}
                </dd>
              </div>
            </dl>
          </section>

          {eventSpeakers.length > 0 && (
            <section aria-labelledby="speakers">
              <h2 id="speakers" className="text-4xl">Speakers</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {eventSpeakers.map((s) => (
                  <li key={s.id}>
                    <Link href={`/speakers/${s.slug}`} className="card flex min-h-16 items-center gap-3 font-semibold hover:shadow-glow">
                      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sage font-heading text-xl text-teal">
                        {s.name.replace("SAMPLE: ", "").charAt(0)}
                      </span>
                      <span>
                        {s.name}
                        {s.title && <span className="block text-sm font-normal"><V>{s.title}</V></span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {days.length > 0 && (
            <section aria-labelledby="programme">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="programme" className="text-4xl">Programme</h2>
                <Link href={`/events/${event.slug}/programme`} className="flex min-h-11 items-center font-semibold underline">
                  Full programme
                </Link>
              </div>
              <p className="mt-2">An overview. Times can change at camp, so check the live programme.</p>
              <div className="mt-5 space-y-6">
                {days.map((d) => (
                  <div key={d.key}>
                    <h3 className="text-2xl">{d.label}</h3>
                    <ul className="mt-2 divide-y divide-teal/10 rounded-card bg-white/70 shadow-card">
                      {d.items.map((s) => (
                        <li key={s.id} className="flex gap-4 px-4 py-3">
                          <span className="flex w-16 shrink-0 items-center gap-1 font-semibold tabular-nums"><Clock aria-hidden className="size-4 shrink-0" />{formatTime(s.starts_at)}</span>
                          <span>
                            {s.title}
                            <span className="block text-sm">{SESSION_TYPE_LABELS[s.type]}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {event.what_to_bring.length > 0 && (
            <section aria-labelledby="bring">
              <h2 id="bring" className="text-4xl">What to bring</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {event.what_to_bring.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span aria-hidden className="size-2 rounded-full bg-mustard" /> <V>{item}</V>
                  </li>
                ))}
              </ul>
              <Link href="/what-to-bring" className="mt-4 inline-flex min-h-11 items-center font-semibold underline">
                Open the tick-off checklist
              </Link>
            </section>
          )}

          {event.faqs.length > 0 && (
            <section aria-labelledby="faqs">
              <h2 id="faqs" className="text-4xl">FAQs</h2>
              <div className="mt-4 space-y-2">
                {event.faqs.map((f) => (
                  <details key={f.q} className="card group">
                    <summary className="cursor-pointer list-none font-semibold marker:hidden">
                      <span className="flex items-center justify-between gap-3">
                        {f.q}
                        <span aria-hidden className="text-2xl leading-none transition-transform group-open:rotate-45">+</span>
                      </span>
                    </summary>
                    <p className="mt-3">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sticky action panel */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="card space-y-3">
            {!isPast && <RegisterCta event={event} className="w-full" />}
            {!isPast && (
              <Button asChild variant="outline" className="w-full">
                <a href={`/events/${event.slug}/calendar.ics`} download>
                  <CalendarPlus aria-hidden /> Add to calendar
                </a>
              </Button>
            )}
            {isPast && <p className="font-semibold">This event has happened. Photos will be in the gallery soon.</p>}
            <p className="text-sm">
              Questions? <Link href="/contact" className="font-semibold underline">Contact us</Link> or read{" "}
              <Link href="/parents" className="font-semibold underline">info for parents</Link>.
            </p>
          </div>
        </aside>
      </div>
    </article>
  );
}
