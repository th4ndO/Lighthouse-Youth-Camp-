import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/admin/form";
import type { Leader } from "@/lib/data/types";
import { LeaderForm } from "../leader-form";
import { deleteLeader, saveLeader } from "../actions";

export const metadata = { title: "Edit leader" };

export default async function EditLeader({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["admin", "editor"]);
  const { id } = await params;
  const sb = await createClient();
  const { data } = await sb.from("leaders").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const l = data as Leader;
  return (
    <div className="max-w-2xl">
      <Link href="/admin/leaders" className="font-semibold underline">← Leaders</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl">{l.name}</h1>
        <ActionButton action={deleteLeader.bind(null, l.id)} label="Delete" variant="ghost" confirm={`Remove ${l.name} from the About page?`} />
      </div>
      <LeaderForm leader={l} action={saveLeader.bind(null, l.id)} />
    </div>
  );
}
