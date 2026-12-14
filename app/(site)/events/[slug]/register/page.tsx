import { notFound } from "next/navigation";
import { ComingSoon } from "@/components/content/coming-soon";
import { getEvent } from "@/lib/data/public";

export const metadata = { title: "Register", robots: { index: false } };

export default async function RegisterPlaceholder({ params }: { params: Promise<{ slug: string }> }) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  return <ComingSoon title="Registration" phase={3} backHref={`/events/${event.slug}`} backLabel="Back to the event" />;
}
