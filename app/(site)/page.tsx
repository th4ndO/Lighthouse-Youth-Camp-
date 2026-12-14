import Link from "next/link";
import { ArrowRight, Backpack, CalendarDays, HelpCircle, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/logo";
import { YearTag } from "@/components/year-tag";
import { Button } from "@/components/ui/button";
import { Countdown } from "@/components/events/countdown";
import { EventCard } from "@/components/events/event-card";
import { RegisterCta } from "@/components/events/register-cta";
import { StatusBadge } from "@/components/events/status-badge";
import { PostCard } from "@/components/news/post-card";
import { getEventGroups, getPosts, getSessionsForEvent, getSpeakers } from "@/lib/data/public";
import { NowNext } from "@/components/programme/now-next";
import { getRegState, spotsLeft } from "@/lib/events/status";
import { formatDateRange, formatYear } from "@/lib/format";
import { site } from "@/lib/site";

/**
 * Home. While an event is live it switches to "Happening now": the Now / Next
 * session and a link to the full programme (brief §3.1).
 */
export default async function HomePage() {
  const [{ upcoming, next }, posts] = await Promise.all([getEventGroups(), getPosts(3)]);
  const state = next ? getRegState(next, next.spotsTaken) : null;
  const [liveSessions, speakers] = state === "live" && next ? await Promise.all([getSessionsForEvent(next.id), getSpeakers()]) : [[], []];
  const left = next ? spotsLeft(next.capacity, next.spotsTaken) : null;
  const others = upcoming.filter((e) => e.id !== next?.id).slice(0, 3);

  // One h1 per page: when "Happening now" is shown, it has the h1.
  const HeroTitle = state === "live" ? "h2" : "h1";

  return (
    <>
      {state === "live" && next && (
        <section className="bg-teal text-cream">
          <div className="mx-auto flex max-w-6xl flex-col items-center px-6 py-10 text-center">
            <p className="font-semibold uppercase tracking-[0.2em] text-mustard">Happening now</p>
            <h1 className="mt-2 max-w-2xl text-5xl text-cream sm:text-6xl">{next.name}</h1>
            <div className="mt-6 flex w-full justify-center">
              {liveSessions.length ? (
                <NowNext sessions={liveSessions} speakers={Object.fromEntries(speakers.map((sp) => [sp.id, sp.name]))} renderedAt={Date.now()} />
              ) : (
                <p className="text-lg">The programme will appear here.</p>
              )}
            </div>
            <Button asChild size="lg" variant="onDark" className="mt-8">
              <Link href={`/events/${next.slug}/programme`}>Today&apos;s full programme</Link>
            </Button>
          </div>
        </section>
      )}
      <section className="mx-auto flex max-w-6xl flex-col items-center px-6 pb-14 pt-8 text-center lg:pt-2">
        <div className="p-[34px]" /* clear space for a 200px emblem */>
          <Logo variant="emblem-full" width={200} priority />
        </div>

        {next ? (
          <>
            {/* Year tag under the logo, about 1/5 of its width away (Brand Guide p.08) */}
            <YearTag year={formatYear(next.starts_at)} prefix={next.year_tag?.split(" ")[0] ?? "Camp"} className="mt-1" />
            {next.theme && <p className="mt-3 text-sm font-semibold uppercase tracking-[0.2em]">{next.theme}</p>}

            <HeroTitle className="mt-8 max-w-2xl text-5xl text-coral-deep sm:text-6xl">{next.name}</HeroTitle>
            <ul className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 text-lg">
              <li className="flex items-center gap-2">
                <CalendarDays aria-hidden className="size-5" /> {formatDateRange(next.starts_at, next.ends_at)}
              </li>
              {next.venue_name && (
                <li className="flex items-center gap-2">
                  <MapPin aria-hidden className="size-5" /> {next.venue_name}
                </li>
              )}
            </ul>
            {state && <StatusBadge state={state} className="mt-4" />}

            {state !== "live" && <Countdown to={next.starts_at} className="mt-8" />}

            <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
              <RegisterCta event={next} />
              <Button asChild size="lg" variant="outline">
                <Link href={`/events/${next.slug}`}>Event details</Link>
              </Button>
            </div>
            {left !== null && (state === "open" || state === "closing_soon") && (
              <p className="mt-3 font-semibold">{left} spots left</p>
            )}
          </>
        ) : (
          <>
            <h1 className="mt-6 max-w-2xl text-5xl text-coral-deep sm:text-6xl">Faith. Fun. Fellowship.</h1>
            <p className="mt-4 max-w-md text-lg">
              Dates for the next camp are coming soon. Keep an eye on the news, or ask your youth leader.
            </p>
            <Button asChild size="lg" className="mt-8">
              <Link href="/news">See the latest news</Link>
            </Button>
          </>
        )}
      </section>

      {posts.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pb-14">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-4xl">Latest news</h2>
            <Link href="/news" className="flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap font-semibold underline">
              All news <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="bg-sage-light/60">
          <div className="mx-auto max-w-6xl px-6 py-14">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-4xl">Also coming up</h2>
              <Link href="/events" className="flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap font-semibold underline">
                All events <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {others.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-teal text-cream">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-4xl text-coral">Quick links</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { href: "/what-to-bring", label: "What to bring", Icon: Backpack },
              { href: "/faq", label: "FAQs", Icon: HelpCircle },
              { href: "/contact", label: "Contact us", Icon: Phone },
            ].map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} className="flex min-h-16 items-center gap-3 rounded-card bg-cream/10 px-5 text-lg font-semibold hover:bg-cream/15">
                  <Icon aria-hidden className="size-6 text-mustard" />
                  {label}
                  <ArrowRight aria-hidden className="ml-auto size-5 text-cream/70" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-lg text-cream/90">
            {site.name} is the youth ministry of {site.church}, {site.city}.{" "}
            <Link href="/about" className="font-semibold text-cream underline">
              Find out more
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
