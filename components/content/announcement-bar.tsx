import { getActiveAnnouncement, usingSampleData } from "@/lib/data/public";
import { LiveAnnouncementBar } from "./live-announcement-bar";

/**
 * Site-wide notice. Rendered on the server (so it's there without JavaScript and
 * offline), then re-checked in the browser so an urgent notice shows straight
 * away rather than when the cached page next refreshes.
 */
export async function AnnouncementBar() {
  const a = await getActiveAnnouncement();
  return <LiveAnnouncementBar initial={a} live={!usingSampleData} />;
}
