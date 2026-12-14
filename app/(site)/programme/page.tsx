import { redirect } from "next/navigation";
import { getEventGroups } from "@/lib/data/public";
import { ComingSoon } from "@/components/content/coming-soon";

export const revalidate = 60;
export const metadata = { title: "Programme" };

/** Bottom-tab shortcut: goes to the next (or live) event's programme. */
export default async function ProgrammeShortcut() {
  const { next } = await getEventGroups();
  if (next) redirect(`/events/${next.slug}/programme`);
  return <ComingSoon title="Programme" phase={4} />;
}
