import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { MORE_LINKS } from "@/components/layout/nav";

export const metadata = { title: "More" };

export default function MorePage() {
  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <h1 className="text-5xl">More</h1>
      <ul className="mt-6 divide-y divide-teal/10 rounded-card bg-white/70 shadow-card">
        {MORE_LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="flex min-h-14 items-center justify-between px-5 text-lg font-semibold">
              {l.label}
              <ChevronRight aria-hidden className="size-5 text-teal/60" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
