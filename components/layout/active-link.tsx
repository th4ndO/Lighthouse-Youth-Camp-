"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Link that marks itself as the current page (for the animated underline). */
export function ActiveLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const p = usePathname();
  const active = href === "/" ? p === "/" : p.startsWith(href);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={className}>
      {children}
    </Link>
  );
}
