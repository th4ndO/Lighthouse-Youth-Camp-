import Link from "next/link";
import { redirect } from "next/navigation";
import { getEventGroups } from "@/lib/data/public";
import { PageHeader } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";

// Dynamic, so the redirect is never cached by browsers and always points at the current event.
export const dynamic = "force-dynamic";
export const metadata = { title: "Programme" };

/** Bottom-tab shortcut: goes to the next (or live) event's programme. */
export default async function ProgrammeShortcut() {
  const { next } = await getEventGroups();
  if (next) redirect(`/events/${next.slug}/programme`);
  return (
    <>
      <PageHeader title="Programme" intro="There's no camp or conference coming up right now." />
      <div className="mx-auto max-w-md px-5 pb-12 text-center">
        <Button asChild><Link href="/events">See past events</Link></Button>
      </div>
    </>
  );
}
