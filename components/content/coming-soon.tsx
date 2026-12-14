import Link from "next/link";
import { Button } from "@/components/ui/button";

/** TEMPORARY placeholder for routes later build phases fill in. */
export function ComingSoon({ title, phase, backHref = "/", backLabel = "Back home" }: { title: string; phase: number; backHref?: string; backLabel?: string }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-16 text-center">
      <h1 className="text-5xl">{title}</h1>
      <span className="mustard-rule mx-auto mt-5" aria-hidden />
      <p className="mt-5 text-lg">This page is on its way. Check back soon!</p>
      <p className="mt-1 text-sm">(Build phase {phase})</p>
      <Button asChild className="mt-8">
        <Link href={backHref}>{backLabel}</Link>
      </Button>
    </div>
  );
}
