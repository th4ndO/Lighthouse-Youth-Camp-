import Link from "next/link";
import { Logo } from "@/components/logo";
import { PageHeader, Placeholder } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";
import { isPlaceholder, site } from "@/lib/site";
import { PersonAvatar } from "@/components/person-avatar";
import { getLeaders } from "@/lib/data/public";

export const metadata = { title: "About us", description: `Who we are: the youth camp of ${site.church}, ${site.city}.` };

// The logo meaning comes from the Brand Guide p.02.
const MEANING = [
  { title: "The lighthouse", body: "Jesus is the light of the world. A lighthouse guides people home safely, which is what camp does for every young person who comes." },
  { title: "The beams of light", body: "The light shines up and out to both sides, making the shape of a cross above the tower." },
  { title: "The hill", body: "The outdoors and the camp itself: a place set apart to meet God and each other." },
  { title: "Faith · Fun · Fellowship", body: "What camp is about: growing in faith, enjoying every moment, and doing life together as a church family." },
];

export default async function AboutPage() {
  const leaders = await getLeaders();
  const lead = leaders.find((l) => l.is_lead);
  const team = leaders.filter((l) => !l.is_lead);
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

      {leaders.length > 0 && (
        <section aria-labelledby="leaders" className="border-t border-teal/10">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <div data-reveal className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.2em]">The people behind camp</p>
              <h2 id="leaders" className="mt-2 text-5xl">Our leaders</h2>
              <span className="mustard-rule mt-4" aria-hidden />
            </div>

            {lead && (
              <article data-testid="lead-leader" data-reveal className="mt-10 grid items-center gap-8 rounded-card bg-white p-8 shadow-card sm:grid-cols-[auto_1fr] sm:p-10">
                <PersonAvatar name={lead.name} photo={lead.photo} size={200} className="mx-auto ring-4 ring-mustard sm:mx-0" />
                <div className="text-center sm:text-left">
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-coral-deep">
                    <Role role={lead.role} />
                  </p>
                  <h3 className="mt-2 text-4xl sm:text-5xl">{lead.name}</h3>
                  {lead.bio && <p className="mt-4 text-lg">{lead.bio}</p>}
                </div>
              </article>
            )}

            {team.length > 0 && (
              <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {team.map((l, i) => (
                  <li key={l.id} data-reveal style={{ "--reveal-delay": `${(i % 3) * 0.1}s` } as React.CSSProperties} className="card lift flex flex-col items-center text-center">
                    <PersonAvatar name={l.name} photo={l.photo} size={120} />
                    <h3 className="mt-4 text-2xl">{l.name}</h3>
                    <p className="mt-1 font-semibold"><Role role={l.role} /></p>
                    {l.bio && <p className="mt-3">{l.bio}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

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

function Role({ role }: { role: string }) {
  return isPlaceholder(role) ? <Placeholder>{role}</Placeholder> : <>{role}</>;
}
