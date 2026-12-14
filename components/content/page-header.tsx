import { cn } from "@/lib/utils";

export function PageHeader({ title, intro, className, children }: { title: string; intro?: React.ReactNode; className?: string; children?: React.ReactNode }) {
  return (
    <header className={cn("hero-in mx-auto max-w-3xl px-5 pb-6 pt-10 text-center", className)}>
      <h1 className="text-5xl sm:text-6xl">{title}</h1>
      <span className="mustard-rule mx-auto mt-5" aria-hidden />
      {intro && <p className="mx-auto mt-5 max-w-xl text-lg">{intro}</p>}
      {children}
    </header>
  );
}

/** Highlights unfilled [PLACEHOLDERS] so nobody mistakes them for real content. */
export function Placeholder({ children }: { children: React.ReactNode }) {
  return <mark className="rounded bg-mustard px-1 text-teal" /* solid: teal on mustard is 6:1 on any background */>{children}</mark>;
}
