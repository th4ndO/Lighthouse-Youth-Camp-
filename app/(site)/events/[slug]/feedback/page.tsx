import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent } from "@/lib/data/public";
import { PageHeader } from "@/components/content/page-header";
import { feedbackOpen } from "@/lib/interaction/feedback";
import { sendFeedback } from "./actions";
import { FeedbackForm } from "./feedback-form";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const ev = await getEvent((await params).slug);
  return { title: ev ? `Feedback: ${ev.name}` : "Feedback", robots: { index: false } };
}

export default async function FeedbackPage({ params }: { params: Promise<{ slug: string }> }) {
  const ev = await getEvent((await params).slug);
  if (!ev) notFound();
  const open = feedbackOpen(ev);
  return (
    <>
      <PageHeader crumbs={[{ href: "/events", label: "Events" }, { href: `/events/${ev.slug}`, label: ev.name }]} title="How was it?" intro={`Tell us about ${ev.name}. It's anonymous: we don't ask for your name or email.`} />
    <div className="mx-auto max-w-xl px-5 pb-16">
      {open ? (
        <FeedbackForm action={sendFeedback.bind(null, ev.id)} />
      ) : (
        <p className="card">Feedback opens when the event starts. <Link href={`/events/${ev.slug}`} className="font-semibold underline">Back to the event</Link></p>
      )}
    </div>
    </>
  );
}
