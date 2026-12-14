import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";

/**
 * TEMPORARY (Phase 1): placeholder for pages that later phases build, so the
 * navigation has no dead links in the preview. Each real route added in
 * Phase 2-4 overrides this automatically. Delete this file at the end of Phase 4.
 */
const UPCOMING: Record<string, { title: string; phase: number }> = {
  events: { title: "Events", phase: 2 },
  programme: { title: "Programme", phase: 4 },
  news: { title: "News", phase: 2 },
  speakers: { title: "Speakers", phase: 2 },
  podcast: { title: "Podcast", phase: 2 },
  about: { title: "About", phase: 2 },
  parents: { title: "For parents", phase: 2 },
  "what-to-bring": { title: "What to bring", phase: 2 },
  "code-of-conduct": { title: "Code of conduct", phase: 2 },
  faq: { title: "FAQs", phase: 2 },
  contact: { title: "Contact", phase: 2 },
  privacy: { title: "Privacy policy", phase: 2 },
};

export function generateStaticParams() {
  return Object.keys(UPCOMING).map((k) => ({ soon: [k] }));
}

export default async function ComingSoon({ params }: { params: Promise<{ soon: string[] }> }) {
  const { soon } = await params;
  const page = soon.length === 1 ? UPCOMING[soon[0]] : undefined;
  if (!page) notFound();
  return (
    <div className="mx-auto max-w-xl px-5 py-16 text-center">
      <h1 className="text-5xl">{page.title}</h1>
      <span className="mustard-rule mx-auto mt-5" aria-hidden />
      <p className="mt-5 text-lg">This page is on its way. Check back soon!</p>
      <p className="mt-1 text-sm">(Build phase {page.phase})</p>
      <Button asChild className="mt-8">
        <Link href="/">Back home</Link>
      </Button>
    </div>
  );
}
