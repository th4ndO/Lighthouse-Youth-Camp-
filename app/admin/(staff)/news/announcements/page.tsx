import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionButton, AdminForm, Input, Select } from "@/components/admin/form";
import { formatShortDate, formatTime } from "@/lib/utils";
import { deleteAnnouncement, endAnnouncement, saveAnnouncement } from "../actions";

export const metadata = { title: "Announcement bar" };

const when = (d: string) => `${formatShortDate(d)} ${formatTime(d)}`;

export default async function Announcements() {
  await requireRole(["admin", "editor"]);
  const sb = await createClient();
  const { data } = await sb.from("announcements").select("*").order("active_from", { ascending: false }).limit(50);
  const now = Date.now();
  const rows = (data ?? []).map((a) => ({
    ...a,
    state: Date.parse(a.active_from) > now ? "Scheduled" : a.active_to && Date.parse(a.active_to) <= now ? "Ended" : "Showing",
  }));
  return (
    <div className="max-w-3xl">
      <Link href="/admin/news" className="font-semibold underline">← News</Link>
      <h1 className="mt-2 text-5xl">Announcement bar</h1>
      <p className="mt-2">A short message across the top of every page. If several are showing, the newest wins. Use <strong>Urgent</strong> for weather, transport or safety changes.</p>

      <h2 className="mt-8 text-3xl">New announcement</h2>
      <AdminForm action={saveAnnouncement} submitLabel="Add announcement" className="card mt-3">
        <Input name="message" label="Message" required maxLength={200} hint="Up to 200 characters" />
        <Input name="link" label="Link" optional hint="e.g. /news/bus-times or a full https:// link" />
        <Select name="level" label="Type" defaultValue="info" options={[{ value: "info", label: "Info (teal)" }, { value: "urgent", label: "Urgent (mustard, stands out more)" }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input name="active_from" type="datetime-local" label="Show from (SAST)" optional hint="Blank = now" />
          <Input name="active_to" type="datetime-local" label="Show until (SAST)" optional hint="Blank = until you end it" />
        </div>
      </AdminForm>

      <h2 className="mt-10 text-3xl">Recent</h2>
      {!rows.length ? (
        <p className="card mt-3">None yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {rows.map((a) => (
            <li key={a.id} className="card">
              <p className="text-sm font-semibold">
                <span className={`mr-2 rounded-full px-3 py-1 ${a.state === "Showing" ? "bg-teal text-cream" : "bg-cream-dark"}`}>{a.state}</span>
                {a.level === "urgent" && <span className="mr-2 rounded-full bg-mustard px-3 py-1">Urgent</span>}
                {when(a.active_from)}{a.active_to ? ` → ${when(a.active_to)}` : ""}
              </p>
              <p className="mt-2 text-lg">{a.message}</p>
              {a.link && <p className="text-sm">Link: {a.link}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {a.state !== "Ended" && <ActionButton action={endAnnouncement.bind(null, a.id)} label="End now" />}
                <ActionButton action={deleteAnnouncement.bind(null, a.id)} label="Delete" variant="ghost" confirm="Delete this announcement?" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
