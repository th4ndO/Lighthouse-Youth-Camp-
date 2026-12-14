import { notFound } from "next/navigation";
import { ComingSoon } from "@/components/content/coming-soon";
import { getEvent } from "@/lib/data/public";

export const metadata = { title: "Programme" };

export default async function ProgrammePlaceholder({ params }: { params: Promise<{ slug: string }> }) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  return <ComingSoon title="Live programme" phase={4} backHref={`/events/${event.slug}`} backLabel="Back to the event" />;
}
