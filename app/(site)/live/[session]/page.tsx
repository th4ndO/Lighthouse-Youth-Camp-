import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { existingVoterHash } from "@/lib/interaction/guard";
import { getLiveSession, getLiveState } from "@/lib/interaction/live";
import { usingSampleData } from "@/lib/data/public";
import { formatLongDay } from "@/lib/format";
import { formatTime } from "@/lib/utils";
import { LiveClient } from "./live-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Live session", robots: { index: false } };

export default async function LivePage({ params }: { params: Promise<{ session: string }> }) {
  const { session: id } = await params;
  if (usingSampleData) {
    return (
      <div className="mx-auto max-w-xl px-5 py-10">
        <h1 className="text-5xl">Live session</h1>
        <p className="mt-4 rounded-xl bg-mustard px-4 py-3 font-semibold">
          SAMPLE preview: questions and polls work once the database is connected.
        </p>
      </div>
    );
  }
  const session = await getLiveSession(id);
  if (!session) notFound();
  const initial = await getLiveState(id, await existingVoterHash());
  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <Link href={`/events/${session.event.slug}/programme`} className="font-semibold underline">← Programme</Link>
      <p className="mt-4 text-sm font-semibold uppercase tracking-widest">Live · {session.event.name}</p>
      <h1 className="mt-1 text-5xl">{session.title}</h1>
      <p className="mt-2 text-lg">
        {formatLongDay(session.starts_at)}, {formatTime(session.starts_at)}–{formatTime(session.ends_at)}
        {session.speaker ? ` · ${session.speaker.name}` : ""}
      </p>
      <LiveClient sessionId={session.id} initial={initial} />
    </div>
  );
}
