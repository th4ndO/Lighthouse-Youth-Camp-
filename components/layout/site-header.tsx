import Link from "next/link";
import { Logo } from "@/components/logo";
import { NAV_LINKS } from "./nav";
import { SiteMenu } from "./site-menu";
import { StickyBar } from "./sticky-bar";
import { ActiveLink } from "./active-link";

export function SiteHeader() {
  return (
    <>
      <header className="border-b border-teal/10 bg-cream lg:border-b-0">
        {/* Phones: the 300px horizontal lockup filled most of the screen, so the icon plus
            the name as plain text. Body font, one line, so it reads as the site name and
            doesn't imitate the logo's lettering (Brand Guide p.05: never rebuild the logo). */}
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 min-[400px]:px-4 lg:hidden">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-xl">
            <Logo variant="icon-full" width={48} alt="" priority className="shrink-0" />
            <span className="truncate font-sans text-lg font-bold text-teal">Lighthouse Youth Camp</span>
          </Link>
          <SiteMenu className="shrink-0 px-2 [&>span]:sr-only min-[440px]:[&>span]:not-sr-only" />
        </div>

        {/* Computers: lockup at 300px with clear space, the main pages, Register and the full menu. */}
        <div className="mx-auto hidden max-w-6xl items-center justify-between px-8 py-[42px] lg:flex">
          <Link href="/" aria-label="Lighthouse Youth Camp: home" className="mr-[50px]">
            <Logo variant="horizontal-full" width={300} priority />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            {NAV_LINKS.map((l) => (
              <ActiveLink key={l.href} href={l.href} className="nav-link px-3 py-2.5 font-semibold text-teal">
                {l.label}
              </ActiveLink>
            ))}
            <Link href="/events" className="ml-3 rounded-full bg-coral-deep px-6 py-3 text-lg font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#B44A33] hover:shadow-lg active:scale-[0.98]">
              Register
            </Link>
            <SiteMenu className="ml-1" />
          </nav>
        </div>
      </header>
      <StickyBar />
    </>
  );
}
