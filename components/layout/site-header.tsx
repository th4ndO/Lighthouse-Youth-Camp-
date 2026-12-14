import Link from "next/link";
import { Logo } from "@/components/logo";
import { NAV_LINKS } from "./nav";

export function SiteHeader() {
  return (
    <header className="border-b border-teal/10 bg-cream lg:border-b-0">
      {/* Mobile: horizontal lockup top-left at its 300px brand minimum (115px tall).
          Logo + Register only fit side by side from ~480px wide; narrower phones register
          from the home page button or the Events tab. */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 lg:hidden">
        <Link href="/" aria-label="Lighthouse Youth Camp: home" className="shrink-0 rounded-xl focus-visible:ring-4 focus-visible:ring-mustard">
          <Logo variant="horizontal-full" width={300} priority />
        </Link>
        <Link href="/events" className="hidden shrink-0 rounded-full bg-coral-deep px-4 py-2.5 text-lg font-bold text-white min-[480px]:inline-flex">
          Register
        </Link>
      </div>

      {/* Desktop: horizontal lockup at its 300px minimum. Clear space = 1/6 width = 50px:
          ~42px padding + the SVG's own ~7px margin, and no border or nav inside it. */}
      <div className="mx-auto hidden max-w-6xl items-center justify-between px-8 py-[42px] lg:flex">
        <Link href="/" aria-label="Lighthouse Youth Camp: home" className="mr-[50px]">
          <Logo variant="horizontal-full" width={300} priority />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-4 py-2.5 font-semibold text-teal hover:bg-teal/10"
            >
              {l.label}
            </Link>
          ))}
          <Link href="/events" className="ml-3 rounded-full bg-coral-deep px-6 py-3 text-lg font-bold text-white hover:bg-[#B44A33]">
            Register
          </Link>
        </nav>
      </div>
    </header>
  );
}
