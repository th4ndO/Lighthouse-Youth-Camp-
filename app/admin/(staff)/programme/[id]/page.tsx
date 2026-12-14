import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { eventDayOptions } from "@/lib/admin/days";
import { SessionForm, type SessionRow } from "../session-form";
import { deleteSessionAndReturn, saveSession } from "../actions";
import { ActionButton } from "@/components/admin/form";

export const metadata = { title: "Edit session" };

export default async function EditSession({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["admin", "editor"]);
  const { id } = await params;
  const sb = await createClient();
  const { data: s } = await sb.from("sessions").select("*, event:events(id, name, starts_at, ends_at)").eq("id", id).maybeSingle();
  if (!s) notFound();
  const ev = s.event as { id: string; name: string; starts_at: string; ends_at: string };
  const { data: speakers } = await sb.from("speakers").select("id, name").order("name");
  const live = Date.parse(ev.starts_at) - Date.now() < 86_400_000 && Date.parse(ev.ends_at) > Date.now();
  return (
    <div className="max-w-2xl">
      <Link href={`/admin/programme?event=${ev.id}`} className="font-semibold underline">← Programme: {ev.name}</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl">Edit session</h1>
        <ActionButton action={deleteSessionAndReturn.bind(null, ev.id, s.id)} label="Delete" variant="ghost" confirm={`Delete "${s.title}"?`} />
      </div>
      <SessionForm action={saveSession.bind(null, ev.id, s.id)} days={eventDayOptions(ev.starts_at, ev.ends_at)} speakers={speakers ?? []} session={s as SessionRow} markUpdated={live} />
    </div>
  );
}
