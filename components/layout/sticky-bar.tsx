"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { SiteMenu } from "./site-menu";

/**
 * Compact bar that slides down once the big header has scrolled away, so the menu
 * and Register are always one tap away. Uses the icon logo (fine at 40px).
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
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" aria-label="Lighthouse Youth Camp: home" className="flex items-center gap-2.5 rounded-full">
          <Logo variant="icon-full" width={40} alt="" />
          <span className="font-heading text-2xl uppercase tracking-wider text-teal">LYC</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link href="/events" className="rounded-full bg-coral-deep px-4 py-2 text-lg font-bold text-white transition-transform hover:-translate-y-0.5 active:scale-[0.97]">
            Register
          </Link>
          <SiteMenu />
        </div>
      </div>
    </div>
  );
}
