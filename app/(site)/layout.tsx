import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { BottomTabs } from "@/components/layout/bottom-tabs";
import { AnnouncementBar } from "@/components/content/announcement-bar";
import { ScrollReveal } from "@/components/motion/scroll-reveal";

// Public pages are static and refresh from the database at most every 60 seconds.
export const revalidate = 60;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      {/* The app-style tab bar shows only when the site is installed as an app. */}
      <div className="app-only"><BottomTabs /></div>
      <ScrollReveal />
    </>
  );
}
