import Link from "next/link";
import { ArrowRight, Backpack, HelpCircle, Phone } from "lucide-react";
import { Logo } from "@/components/logo";
import { YearTag } from "@/components/year-tag";
import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";

/**
 * Phase 1 home: brand hero and quick links. Phase 2 adds the countdown,
 * next-event card, news and upcoming events from Supabase; Phase 4 adds
 * the "Happening now" mode.
 */
export default function HomePage() {
  return (
    <>
      <section className="mx-auto flex max-w-6xl flex-col items-center px-6 pb-14 pt-10 text-center lg:pt-4">
        <div className="p-[34px]" /* clear space for a 200px emblem */>
          <Logo variant="emblem-full" width={200} priority />
        </div>
        {/* Year tag sits under the logo, ~1/5 of the logo width away (Brand Guide p.08) */}
        <YearTag year="[YEAR]" className="mt-1" />
        <p className="mt-3 text-sm font-semibold uppercase tracking-[0.2em]">[CAMP THEME]</p>

        <h1 className="mt-8 max-w-2xl text-5xl text-coral-deep sm:text-6xl">
          Faith. Fun. Fellowship.
        </h1>
        <p className="mt-4 max-w-md text-lg">
          The youth camp of {site.church}, {site.city}. Come as you are, and bring a friend.
        </p>
        <span className="mustard-rule mt-6" aria-hidden />

        <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
          <Button asChild size="lg">
            <Link href="/events">
              See upcoming events <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/about">What is camp?</Link>
          </Button>
        </div>
      </section>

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
                <Link
                  href={href}
                  className="flex min-h-16 items-center gap-3 rounded-card bg-cream/10 px-5 text-lg font-semibold hover:bg-cream/15"
                >
                  <Icon aria-hidden className="size-6 text-mustard" />
                  {label}
                  <ArrowRight aria-hidden className="ml-auto size-5 text-cream/70" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
