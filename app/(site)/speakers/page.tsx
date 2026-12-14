import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { SpeakerAvatar } from "@/components/speaker-avatar";
import { getSpeakers } from "@/lib/data/public";

export const metadata = { title: "Speakers", description: "The people sharing the Word and leading at our camps." };

export default async function SpeakersPage() {
  const speakers = await getSpeakers();
  return (
    <>
      <PageHeader title="Speakers" intro="The people sharing the Word, leading worship and running workshops." />
      <div className="mx-auto max-w-5xl px-5 pb-16">
        {speakers.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {speakers.map((s) => (
              <li key={s.id}>
                <Link href={`/speakers/${s.slug}`} className="card flex h-full flex-col items-center gap-3 text-center hover:shadow-glow">
                  <SpeakerAvatar speaker={s} size={112} />
                  <h2 className="text-2xl">{s.name}</h2>
                  {s.title && <p className="font-semibold">{s.title}</p>}
                  {s.church && <p className="text-sm">{s.church}</p>}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-center text-lg">Speakers for the next camp will be announced soon.</p>
        )}
      </div>
    </>
  );
}
