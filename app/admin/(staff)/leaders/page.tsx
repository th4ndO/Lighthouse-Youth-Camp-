import Link from "next/link";
import { Plus, Star } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { PersonAvatar } from "@/components/person-avatar";
import type { Leader } from "@/lib/data/types";

export const metadata = { title: "Leaders" };

export default async function AdminLeaders({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  await requireRole(["admin", "editor"]);
  const { saved, deleted } = await searchParams;
  const sb = await createClient();
  const { data } = await sb.from("leaders").select("*").order("is_lead", { ascending: false }).order("sort_order").order("name");
  const leaders = (data ?? []) as Leader[];
  return (
    <div className="max-w-3xl">
      {(saved || deleted) && <p role="status" className="mb-4 rounded-xl bg-sage px-4 py-3 font-semibold">✓ {saved ? "Leader saved." : "Leader deleted."}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl">Leaders</h1>
        <Button asChild><Link href="/admin/leaders/new"><Plus aria-hidden /> New leader</Link></Button>
      </div>
      <p className="mt-2">Shown on the About page. The main leader / pastor appears first and larger.</p>
      {!leaders.length ? (
        <p className="card mt-6">No leaders yet.</p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {leaders.map((l) => (
            <li key={l.id}>
              <Link href={`/admin/leaders/${l.id}`} className="card flex items-center gap-4 hover:ring-4 hover:ring-mustard">
                <PersonAvatar name={l.name} photo={l.photo} size={56} />
                <span>
                  <span className="flex items-center gap-1.5 text-lg font-semibold">
                    {l.name}
                    {l.is_lead && <Star aria-label="Main leader" className="size-4 fill-mustard text-teal" />}
                  </span>
                  <span className="block text-sm">{l.role}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
