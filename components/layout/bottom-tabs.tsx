"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Clock, Home, Menu, Newspaper } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Home", Icon: Home, match: (p: string) => p === "/" },
  { href: "/programme", label: "Programme", Icon: Clock, match: (p: string) => p.startsWith("/programme") || p.endsWith("/programme") },
  { href: "/events", label: "Events", Icon: CalendarDays, match: (p: string) => p.startsWith("/events") && !p.endsWith("/programme") },
  { href: "/news", label: "News", Icon: Newspaper, match: (p: string) => p.startsWith("/news") },
  { href: "/more", label: "More", Icon: Menu, match: (p: string) => p.startsWith("/more") },
];

export function BottomTabs() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-teal/10 bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ href, label, Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-teal/70",
                  active && "text-teal",
                )}
              >
                <span className={cn("rounded-full px-4 py-1", active && "bg-mustard/50")}>
                  <Icon aria-hidden className="size-5" strokeWidth={active ? 2.4 : 1.8} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
