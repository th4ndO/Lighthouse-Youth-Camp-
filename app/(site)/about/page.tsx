import Link from "next/link";
import { Logo } from "@/components/logo";
import { PageHeader, Placeholder } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";

export const metadata = { title: "About us", description: `Who we are: the youth camp of ${site.church}, ${site.city}.` };

// The logo meaning comes from the Brand Guide p.02.
const MEANING = [
  { title: "The lighthouse", body: "Jesus is the light of the world. A lighthouse guides people home safely, which is what camp does for every young person who comes." },
  { title: "The beams of light", body: "The light shines up and out to both sides, making the shape of a cross above the tower." },
  { title: "The hill", body: "The outdoors and the camp itself: a place set apart to meet God and each other." },
  { title: "Faith · Fun · Fellowship", body: "What camp is about: growing in faith, enjoying every moment, and doing life together as a church family." },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader title="About us" intro={`${site.name} is the youth ministry of ${site.church} in ${site.city}.`} />
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 lg:grid-cols-2 lg:gap-16">
        <section aria-labelledby="who" data-reveal>
          <p className="text-sm font-semibold uppercase tracking-[0.2em]">Our story</p>
          <h2 id="who" className="mt-2 text-5xl">Who we are</h2>
          <span className="mustard-rule mt-4" aria-hidden />
          <p className="mt-5 text-lg"><Placeholder>[ABOUT TEXT: a few friendly sentences about the youth and the camp, from the church]</Placeholder></p>
        </section>
        <section aria-labelledby="vision" data-reveal style={{ "--reveal-delay": "0.12s" } as React.CSSProperties} className="rounded-card bg-white p-8 shadow-card">
          <p className="text-sm font-semibold uppercase tracking-[0.2em]">Where we&apos;re going</p>
          <h2 id="vision" className="mt-2 text-4xl">Our vision</h2>
          <p className="mt-4 text-lg"><Placeholder>[VISION STATEMENT]</Placeholder></p>
        </section>
      </div>

      <section aria-labelledby="logo" className="bg-teal text-cream">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-[auto_1fr] lg:gap-16">
          <div data-reveal className="flex justify-center p-[25px]">
            <Logo variant="emblem-white" width={200} />
          </div>
          <div>
            <h2 id="logo" data-reveal className="text-5xl text-coral">What our logo means</h2>
            <dl className="mt-8 grid gap-8 sm:grid-cols-2">
              {MEANING.map((m, i) => (
                <div key={m.title} data-reveal style={{ "--reveal-delay": `${i * 0.08}s` } as React.CSSProperties}>
                  <dt className="font-heading text-2xl uppercase tracking-wide text-mustard">{m.title}</dt>
                  <dd className="mt-1 text-lg text-cream/90">{m.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 sm:flex-row sm:items-center sm:justify-between">
        <div data-reveal>
          <h2 className="text-4xl">Come to camp</h2>
          <p className="mt-2 text-lg">See what&apos;s coming up and what a weekend looks like.</p>
        </div>
        <div className="flex w-full max-w-sm flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row">
          <Button asChild size="lg"><Link href="/events">See upcoming events</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href="/what-to-expect">What to expect</Link></Button>
        </div>
      </section>
    </>
  );
}
