"use client";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { MENU_GROUPS } from "./nav";

/** "Menu" button + slide-in panel with every page. Closes on Esc, on a link, or tapping outside. */
export function SiteMenu({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  // The panel is portalled to <body>: inside the sticky bar (which slides with a transform)
  // a fixed-position panel would be squeezed into the bar's own height.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Tab" && panel.current) {
        // Keep keyboard focus inside the open menu.
        const f = [...panel.current.querySelectorAll<HTMLElement>("a, button")];
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const btn = button.current;
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      btn?.focus();
    };
  }, [open]);

  let i = 0;
  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          "inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold transition-colors",
          tone === "light" ? "text-teal hover:bg-teal/10" : "text-cream hover:bg-cream/10",
          className,
        )}
      >
        <Menu aria-hidden className="size-6" />
        <span>Menu</span>
      </button>

      {mounted && createPortal(
      <div className={cn("fixed inset-0 z-[60]", open ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!open}>
        <div
          onClick={() => setOpen(false)}
          className={cn("absolute inset-0 bg-teal-900/60 backdrop-blur-sm transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}
        />
        <div
          id={panelId}
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          inert={!open}
          className={cn(
            "absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto bg-teal text-cream transition-transform duration-300 ease-out motion-reduce:transition-none",
            open ? "translate-x-0 shadow-2xl" : "translate-x-full shadow-none",
          )}
        >
          <div className="flex items-center justify-between px-5 py-4">
            <Logo variant="icon-white" width={44} alt="" />
            <button type="button" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold hover:bg-cream/10">
              <X aria-hidden className="size-6" /> Close
            </button>
          </div>
          <nav aria-label="All pages" className="grid gap-8 px-6 pb-6 pt-2 sm:grid-cols-2">
            {MENU_GROUPS.map((g) => (
              <div key={g.title} className={g.title === "Camp" ? "sm:col-span-2" : undefined}>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-mustard">{g.title}</p>
                <ul className="mt-2">
                  {g.links.map((l) => {
                    const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
                    const delay = 60 + 30 * i++;
                    return (
                      <li
                        key={l.href}
                        style={{ transitionDelay: open ? `${delay}ms` : "0ms" }}
                        className={cn(
                          "transition-all duration-500 motion-reduce:transition-none",
                          open ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0",
                        )}
                      >
                        <Link
                          href={l.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "block py-1.5 font-heading text-3xl uppercase tracking-wide transition-colors hover:text-mustard",
                            active && "text-mustard",
                          )}
                        >
                          {l.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="mt-auto px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <Link
              href="/events"
              onClick={() => setOpen(false)}
              className="flex min-h-14 w-full items-center justify-center rounded-full bg-cream text-lg font-bold text-teal transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
            >
              Register for camp
            </Link>
            <Link href="/privacy" onClick={() => setOpen(false)} className="mt-4 inline-block text-sm text-cream/80 underline">
              Privacy policy
            </Link>
          </div>
        </div>
      </div>,
        document.body,
      )}
    </>
  );
}
