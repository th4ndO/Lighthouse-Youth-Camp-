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
      <div className="mx-auto max-w-3xl space-y-14 px-5 pb-16">
        <section aria-labelledby="who" className="prose-lyc mx-auto">
          <h2 id="who">Who we are</h2>
          <p><Placeholder>[ABOUT TEXT: a few friendly sentences about the youth and the camp, from the church]</Placeholder></p>
          <h2>Our vision</h2>
          <p><Placeholder>[VISION STATEMENT]</Placeholder></p>
        </section>

        <section aria-labelledby="logo" className="rounded-card bg-teal px-6 py-10 text-cream">
          <h2 id="logo" className="text-center text-4xl text-coral">What our logo means</h2>
          <div className="mt-8 flex justify-center">
            <div className="p-[25px]"><Logo variant="emblem-white" width={150} /></div>
          </div>
          <dl className="mt-6 grid gap-6 sm:grid-cols-2">
            {MEANING.map((m) => (
              <div key={m.title}>
                <dt className="font-heading text-2xl uppercase tracking-wide text-mustard">{m.title}</dt>
                <dd className="mt-1">{m.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild size="lg"><Link href="/events">See upcoming events</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href="/what-to-expect">What to expect</Link></Button>
        </div>
      </div>
    </>
  );
}
