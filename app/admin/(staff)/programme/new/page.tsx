import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { eventDayOptions } from "@/lib/admin/days";
import { SessionForm } from "../session-form";
import { saveSession } from "../actions";

export const metadata = { title: "Add session" };

export default async function NewSession({ searchParams }: { searchParams: Promise<{ event?: string; day?: string }> }) {
  await requireRole(["admin", "editor"]);
  const sp = await searchParams;
  const sb = await createClient();
  const { data: ev } = await sb.from("events").select("id, name, starts_at, ends_at").eq("id", sp.event ?? "").maybeSingle();
  if (!ev) redirect("/admin/programme");
  const { data: speakers } = await sb.from("speakers").select("id, name").order("name");
  const live = Date.parse(ev.starts_at) - Date.now() < 86_400_000 && Date.parse(ev.ends_at) > Date.now();
  return (
    <div className="max-w-2xl">
      <Link href={`/admin/programme?event=${ev.id}`} className="font-semibold underline">← Programme: {ev.name}</Link>
      <h1 className="mt-2 mb-6 text-5xl">Add session</h1>
      <SessionForm action={saveSession.bind(null, ev.id, null)} days={eventDayOptions(ev.starts_at, ev.ends_at)} speakers={speakers ?? []} defaultDay={sp.day} markUpdated={live} />
    </div>
  );
}
