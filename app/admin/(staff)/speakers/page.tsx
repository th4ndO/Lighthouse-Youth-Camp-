import Link from "next/link";
import { Plus } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { SpeakerAvatar } from "@/components/speaker-avatar";
import type { Speaker } from "@/lib/data/types";

export const metadata = { title: "Speakers" };

export default async function AdminSpeakers({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  await requireRole(["admin", "editor"]);
  const { saved, deleted } = await searchParams;
  const sb = await createClient();
  const { data } = await sb.from("speakers").select("*").order("name");
  const speakers = (data ?? []) as Speaker[];
  return (
    <div className="max-w-3xl">
      {(saved || deleted) && <p role="status" className="mb-4 rounded-xl bg-sage px-4 py-3 font-semibold">✓ {saved ? "Speaker saved." : "Speaker deleted."}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl">Speakers</h1>
        <Button asChild><Link href="/admin/speakers/new"><Plus aria-hidden /> New speaker</Link></Button>
      </div>
      {!speakers.length ? (
        <p className="card mt-6">No speakers yet.</p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {speakers.map((s) => (
            <li key={s.id}>
              <Link href={`/admin/speakers/${s.id}`} className="card flex items-center gap-4 hover:ring-4 hover:ring-mustard">
                <SpeakerAvatar speaker={s} size={56} />
                <span>
                  <span className="block text-lg font-semibold">{s.name}</span>
                  {s.title && <span className="block text-sm">{s.title}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
