import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Full-width page banner: breadcrumb, big title, intro. Content after it starts on cream.
 * `crumbs` sits between Home and the title (e.g. Events > Camp 2027 > Programme).
 */
export function PageHeader({
  title,
  intro,
  className,
  children,
  crumbs = [],
}: {
  title: string;
  intro?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
  crumbs?: { href: string; label: string }[];
}) {
  return (
    <header className={cn("page-banner relative mb-10 overflow-hidden bg-teal text-cream sm:mb-14", className)}>
      <span aria-hidden className="banner-beam" />
      <div className="hero-in relative mx-auto max-w-6xl px-5 pb-12 pt-8 sm:pb-16 sm:pt-12">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-2 text-sm text-cream/85">
            <li><Link href="/" className="underline-offset-4 hover:underline">Home</Link></li>
            {crumbs.map((c) => (
              <li key={c.href} className="flex items-center gap-2">
                <span aria-hidden>/</span>
                <Link href={c.href} className="underline-offset-4 hover:underline">{c.label}</Link>
              </li>
            ))}
            <li className="flex items-center gap-2" aria-current="page"><span aria-hidden>/</span><span className="font-semibold text-cream">{title}</span></li>
          </ol>
        </nav>
        <h1 className="mt-5 max-w-3xl text-5xl text-cream sm:text-7xl">{title}</h1>
        <span className="mustard-rule mt-5" aria-hidden />
        {intro && <p className="mt-5 max-w-2xl text-lg text-cream/90 [&_a]:text-cream">{intro}</p>}
        {children}
      </div>
    </header>
  );
}

/** Highlights unfilled [PLACEHOLDERS] so nobody mistakes them for real content. */
export function Placeholder({ children }: { children: React.ReactNode }) {
  return <mark className="rounded bg-mustard px-1 text-teal" /* solid: teal on mustard is 6:1 on any background */>{children}</mark>;
}
