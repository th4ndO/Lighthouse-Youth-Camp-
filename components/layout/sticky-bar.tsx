"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { SiteMenu } from "./site-menu";

/**
 * Compact bar that slides down once the big header has scrolled away, so the menu
 * and Register are always one tap away. The horizontal logo can't go below 300px
 * (Brand Guide: smaller than that, switch to the icon), which filled most of a phone
 * screen, so the bar shows the icon with the name as plain body text. Don't style that
 * text like the logo's lettering (stacked Anton capitals): that would rebuild the logo.
 */
export function StickyBar() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 220);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b border-teal/10 bg-cream/90 backdrop-blur-md transition-transform duration-300 motion-reduce:transition-none",
        show ? "translate-y-0 shadow-md" : "-translate-y-full",
      )}
      inert={!show}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-1 px-3 py-1.5 min-[400px]:px-4">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-xl">
          <Logo variant="icon-full" width={44} alt="" className="shrink-0" />
          <span className="truncate font-sans text-lg font-bold text-teal">Lighthouse Youth Camp</span>
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          {/* Phones only have room for the logo and the menu; Register is inside the menu. */}
          <Link href="/events" className="hidden rounded-full min-[560px]:inline-block bg-coral-deep px-4 py-2 text-lg font-bold text-white transition-transform hover:-translate-y-0.5 active:scale-[0.97]">
            Register
          </Link>
          <SiteMenu className="px-2 [&>span]:sr-only min-[440px]:[&>span]:not-sr-only" />
        </div>
      </div>
    </div>
  );
}
