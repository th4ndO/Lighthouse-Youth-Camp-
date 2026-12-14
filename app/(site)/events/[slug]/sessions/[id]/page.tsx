import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent, getSessionsForEvent, getSpeakers, getSessionNotes } from "@/lib/data/public";
import { Markdown } from "@/components/content/markdown";
import { SpeakerAvatar } from "@/components/speaker-avatar";
import { SESSION_TYPE_LABEL } from "@/lib/programme";
import { formatLongDay } from "@/lib/format";
import { formatTime } from "@/lib/utils";
import { usingSampleData } from "@/lib/data/public";

export const revalidate = 60;

async function load(slug: string, id: string) {
  const event = await getEvent(slug);
  if (!event) return null;
  const session = (await getSessionsForEvent(event.id)).find((s) => s.id === id);
  if (!session) return null;
  return { event, session };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }): Promise<Metadata> {
  const { slug, id } = await params;
  const d = await load(slug, id);
  return { title: d ? d.session.title : "Session" };
}

/** Sermon / session page: speaker, scripture, notes and (after camp) the recording. */
export default async function SessionPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const d = await load(slug, id);
  if (!d) notFound();
  const { event, session } = d;
  const [speakers, notes] = await Promise.all([getSpeakers(), getSessionNotes(session.id)]);
  const speaker = speakers.find((s) => s.id === session.speaker_id);
  return (
    <article className="mx-auto max-w-2xl px-5 py-10">
      <Link href={`/events/${event.slug}/programme`} className="font-semibold underline">← Programme</Link>
      <p className="mt-4 text-sm font-semibold uppercase tracking-widest">{SESSION_TYPE_LABEL[session.type]} · {event.name}</p>
      <h1 className="mt-2 text-5xl">{session.title}</h1>
      <p className="mt-2 text-lg">
        {formatLongDay(session.starts_at)}, {formatTime(session.starts_at)}–{formatTime(session.ends_at)}{session.venue ? ` · ${session.venue}` : ""}
      </p>
      {speaker && (
        <Link href={`/speakers/${speaker.slug}`} className="card mt-6 flex items-center gap-4 hover:ring-4 hover:ring-mustard">
          <SpeakerAvatar speaker={speaker} size={64} />
          <span>
            <span className="block text-xl font-semibold">{speaker.name}</span>
            {speaker.title && <span className="block">{speaker.title}</span>}
          </span>
        </Link>
      )}
      {!usingSampleData && ["word", "worship", "workshop"].includes(session.type) && Date.parse(session.ends_at) + 2 * 3_600_000 > Date.now() && (
        <p className="mt-6">
          <Link href={`/live/${session.id}`} className="inline-flex min-h-12 items-center rounded-full bg-teal px-6 text-lg font-bold text-cream">
            Ask a question &amp; vote
          </Link>
        </p>
      )}
      {session.scripture && (
        <p className="mt-6 rounded-xl bg-mustard px-4 py-3 text-lg font-semibold">Scripture: {session.scripture}</p>
      )}
      {session.description && <p className="mt-6 text-lg">{session.description}</p>}
      {notes?.notes_md && (
        <section className="mt-8">
          <h2 className="text-3xl">Notes</h2>
          <div className="mt-3"><Markdown>{notes.notes_md}</Markdown></div>
        </section>
      )}
      {notes?.media_url && (
        <p className="mt-8">
          <a href={notes.media_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center rounded-full bg-coral-deep px-6 text-lg font-bold text-white">
            Listen to the recording
          </a>
        </p>
      )}
      {!notes?.notes_md && !notes?.media_url && <p className="mt-8">Notes and the recording will be added here after the session.</p>}
    </article>
  );
}
