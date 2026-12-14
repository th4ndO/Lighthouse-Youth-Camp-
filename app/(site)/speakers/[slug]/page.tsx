import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SpeakerAvatar } from "@/components/speaker-avatar";
import { getPastMessagesForSpeaker, getSpeaker, getSpeakers, getUpcomingSessionsForSpeaker } from "@/lib/data/public";
import { SESSION_TYPE_LABELS } from "@/lib/data/types";
import { formatShortDate, formatTime } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getSpeakers()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getSpeaker((await params).slug);
  return s ? { title: s.name, description: s.bio?.slice(0, 160) ?? undefined } : {};
}

export default async function SpeakerPage({ params }: Props) {
  const speaker = await getSpeaker((await params).slug);
  if (!speaker) notFound();
  const [upcoming, past] = await Promise.all([getUpcomingSessionsForSpeaker(speaker.id), getPastMessagesForSpeaker(speaker.id)]);
  return (
    <article className="mx-auto max-w-3xl px-5 py-10">
      <header className="flex flex-col items-center text-center">
        <SpeakerAvatar speaker={speaker} size={160} />
        <h1 className="mt-5 text-5xl">{speaker.name}</h1>
        {speaker.title && <p className="mt-2 text-lg font-semibold">{speaker.title}</p>}
        {speaker.church && <p>{speaker.church}</p>}
        <span className="mustard-rule mt-5" aria-hidden />
      </header>
      {speaker.bio && <p className="prose-lyc mx-auto mt-6">{speaker.bio}</p>}

      {upcoming.length > 0 && (
        <section className="mt-12" aria-labelledby="leading">
          <h2 id="leading" className="text-3xl">Leading at</h2>
          <div className="mt-4 space-y-4">
            {upcoming.map(({ event, sessions }) => (
              <div key={event.id} className="card">
                <h3 className="text-2xl">
                  <Link href={`/events/${event.slug}`} className="underline-offset-4 hover:underline">{event.name}</Link>
                </h3>
                <ul className="mt-2 space-y-1">
                  {sessions.map((s) => (
                    <li key={s.id}>
                      <span className="font-semibold tabular-nums">{formatShortDate(s.starts_at)} {formatTime(s.starts_at)}</span> · {s.title}{" "}
                      <span className="text-sm">({SESSION_TYPE_LABELS[s.type]})</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section className="mt-12" aria-labelledby="past">
          <h2 id="past" className="text-3xl">Past messages</h2>
          <ul className="mt-4 space-y-3">
            {past.map((m) => (
              <li key={m.id}>
                <Link href={`/events/${m.event.slug}/sessions/${m.id}`} className="card block hover:ring-4 hover:ring-mustard">
                  <span className="block text-xl font-semibold">{m.title}</span>
                  <span className="block text-sm">
                    {m.event.name} · {formatShortDate(m.starts_at)} {m.starts_at.slice(0, 4)}
                    {m.scripture ? ` · ${m.scripture}` : ""}
                    {m.hasRecording ? " · Recording" : " · Notes"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
