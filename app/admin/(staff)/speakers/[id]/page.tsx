import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/admin/form";
import type { Speaker } from "@/lib/data/types";
import { SpeakerForm } from "../speaker-form";
import { deleteSpeaker, saveSpeaker } from "../actions";

export const metadata = { title: "Edit speaker" };

export default async function EditSpeaker({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["admin", "editor"]);
  const { id } = await params;
  const sb = await createClient();
  const { data } = await sb.from("speakers").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const s = data as Speaker;
  return (
    <div className="max-w-2xl">
      <Link href="/admin/speakers" className="font-semibold underline">← Speakers</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl">{s.name}</h1>
        <ActionButton action={deleteSpeaker.bind(null, s.id)} label="Delete" variant="ghost" confirm={`Delete ${s.name}? Their sessions stay in the programme without a speaker.`} />
      </div>
      <SpeakerForm speaker={s} action={saveSpeaker.bind(null, s.id)} />
    </div>
  );
}
