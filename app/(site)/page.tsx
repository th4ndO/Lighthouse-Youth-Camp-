import Link from "next/link";
import { ArrowRight, Backpack, BookOpen, CalendarDays, HelpCircle, MapPin, ShieldCheck, Sparkles, Users } from "lucide-react";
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
      <section className="relative overflow-hidden border-b border-teal/10">
        <div className="hero-in mx-auto grid max-w-6xl items-center gap-0 px-6 pb-12 pt-4 lg:grid-cols-[1.15fr_1fr] lg:gap-12 lg:py-20">
          {/* Text: left on computers; centred under the logo on phones. */}
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            {next ? (
              <>
                <p className="hidden text-sm font-semibold uppercase tracking-[0.2em] lg:block">
                  {site.church} · {site.city}
                </p>
                <HeroTitle className="mt-0 lg:mt-4 text-5xl text-coral-deep sm:text-7xl">{next.name}</HeroTitle>
                {next.theme && <p className="mt-3 text-sm font-semibold uppercase tracking-[0.2em]">{next.theme}</p>}
                <ul className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1 text-lg lg:justify-start">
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

                {state !== "live" && <Countdown to={next.starts_at} className="mt-7" />}

                <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center lg:justify-start">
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
                <p className="hidden text-sm font-semibold uppercase tracking-[0.2em] lg:block">
                  {site.church} · {site.city}
                </p>
                {/* Fellowship in the beam mustard at the owner's request (Dec 2026). Mustard on cream is
                    only 1.5:1, below the Brand Guide's text rule; keep it to this large headline. */}
                <h1 className="mt-0 lg:mt-4 text-5xl text-teal sm:text-7xl">
                  Faith. <span className="text-coral-deep">Fun.</span> <span className="text-mustard">Fellowship.</span>
                </h1>
                <p className="mt-3 max-w-md text-lg">
                  Dates for the next camp are coming soon. Keep an eye on the news, or ask your youth leader.
                </p>
                <Button asChild size="lg" className="mt-6">
                  <Link href="/news">See the latest news</Link>
                </Button>
              </>
            )}
          </div>

          {/* Emblem with the light beam behind it: at the top on phones, on the right on computers. */}
          <div className="order-first flex flex-col items-center lg:order-last">
            <div className="relative p-[34px]" /* clear space for the emblem */>
              <span aria-hidden className="beam" />
              <span aria-hidden className="halo" />
              <div className="float-slow relative">
                <Logo variant="emblem-full" width={200} priority className="lg:hidden" />
                <Logo variant="emblem-full" width={320} priority className="hidden lg:block" />
              </div>
            </div>
            {/* Year tag under the logo, about 1/5 of its width away (Brand Guide p.08) */}
            {next && <YearTag year={formatYear(next.starts_at)} prefix={next.year_tag?.split(" ")[0] ?? "Camp"} className="mt-1" />}
          </div>
        </div>
      </section>

      <section aria-labelledby="pillars" className="bg-teal text-cream">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <p data-reveal className="text-sm font-semibold uppercase tracking-[0.2em] text-mustard">What camp is about</p>
          <h2 id="pillars" data-reveal className="mt-2 text-5xl text-cream">Faith. Fun. Fellowship.</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { Icon: BookOpen, title: "Faith", text: "Worship, Bible teaching and time to pray, so you go home closer to Jesus." },
              { Icon: Sparkles, title: "Fun", text: "Games, challenges, music and late-night laughs you'll talk about all year." },
              { Icon: Users, title: "Fellowship", text: "Make friends, find your people, and grow together with your youth group." },
            ].map(({ Icon, title, text }, i) => (
              <li key={title} data-reveal style={{ "--reveal-delay": `${i * 0.12}s` } as React.CSSProperties}
                className="lift rounded-card bg-cream/10 p-6 ring-1 ring-cream/10 hover:bg-cream/15">
                <h3 className="flex items-center gap-3 text-3xl text-cream">
                  <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-mustard text-teal">
                    <Icon aria-hidden className="size-6" />
                  </span>
                  {title}
                </h3>
                <p className="mt-2 text-lg text-cream/90">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-14">
          <div data-reveal className="flex flex-col items-start gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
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
            <div data-reveal className="flex flex-col items-start gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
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

      <section aria-labelledby="plan" className="border-t border-teal/10">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div data-reveal className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em]">Getting ready</p>
            <h2 id="plan" className="mt-2 text-5xl">Plan for camp</h2>
            <p className="mt-3 text-lg">Everything campers and parents need to know before camp.</p>
          </div>
          <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: "/what-to-expect", label: "What to expect", text: "What a weekend at camp looks like, from morning to night.", Icon: Sparkles },
              { href: "/what-to-bring", label: "What to bring", text: "A packing list you can tick off as you go.", Icon: Backpack },
              { href: "/parents", label: "For parents", text: "Consent, supervision, medical care, costs and how to reach us.", Icon: ShieldCheck },
              { href: "/faq", label: "FAQs", text: "Quick answers to the questions we get most.", Icon: HelpCircle },
            ].map(({ href, label, text, Icon }, i) => (
              <li key={href} data-reveal style={{ "--reveal-delay": `${i * 0.1}s` } as React.CSSProperties} className="border-t-4 border-mustard pt-5">
                <h3 className="flex items-center gap-3 text-3xl">
                  <Icon aria-hidden className="size-7 shrink-0 text-coral-deep" />
                  {label}
                </h3>
                <p className="mt-2 text-lg">{text}</p>
                <Link href={href} className="group mt-3 inline-flex min-h-11 items-center gap-1 font-semibold underline">
                  Read more<span className="sr-only">: {label}</span>
                  <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="contact-cta" className="relative overflow-hidden">
        <div data-reveal className="mx-auto flex max-w-6xl flex-col items-center px-6 py-16 text-center">
          <h2 id="contact-cta" className="text-5xl">Got questions?</h2>
          <p className="mt-3 max-w-lg text-lg">
            {site.name} is the youth ministry of {site.church}, {site.city}. Parents, campers and leaders: we&apos;d love to hear from you.
          </p>
          <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Button asChild size="lg">
              <Link href="/contact">Contact us</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/about">About us</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
