import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { BottomTabs } from "@/components/layout/bottom-tabs";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Announcement bar (Phase 2) renders here */}
      <SiteHeader />
      <main id="main">
        {children}
      </main>
      <SiteFooter />
      <BottomTabs />
    </>
  );
}
