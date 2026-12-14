import Link from "next/link";
import { Logo } from "@/components/logo";
import { NAV_LINKS } from "./nav";

export function SiteHeader() {
  return (
    <header className="border-b border-teal/10 bg-cream lg:border-b-0">
      {/* Mobile: icon + LYC (icon min 32px) */}
      <div className="flex h-16 items-center justify-between px-4 lg:hidden">
        <Link href="/" className="flex items-center gap-2.5 rounded-full focus-visible:ring-4 focus-visible:ring-mustard" aria-label="Lighthouse Youth Camp: home">
          <Logo variant="icon-full" width={40} priority alt="" />
          <span className="font-heading text-2xl uppercase tracking-wider text-teal">LYC</span>
        </Link>
        <Link href="/events" className="rounded-full bg-coral-deep px-4 py-2.5 text-lg font-bold text-white">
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
