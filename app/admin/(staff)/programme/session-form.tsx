import { AdminForm, Area, Check, Input, Select } from "@/components/admin/form";
import type { AdminState } from "@/lib/admin/state";
import { SESSION_TYPES } from "@/lib/programme";
import { formatTime } from "@/lib/utils";
import { sastDate } from "@/lib/admin/datetime";

export type SessionRow = {
  id: string; starts_at: string; ends_at: string; title: string; type: string; speaker_id: string | null; venue: string | null;
  description: string | null; scripture: string | null; notes_md: string | null; media_url: string | null; is_updated: boolean;
};

export function SessionForm({
  action, days, speakers, session, defaultDay, markUpdated,
}: {
  action: (s: AdminState, fd: FormData) => Promise<AdminState>;
  days: { key: string; label: string }[];
  speakers: { id: string; name: string }[];
  session?: SessionRow;
  defaultDay?: string;
  markUpdated: boolean;
}) {
  const s = session;
  return (
    <AdminForm action={action} submitLabel={s ? "Save session" : "Add session"} className="card">
      <Select name="date" label="Day" defaultValue={s ? sastDate(s.starts_at) : defaultDay ?? days[0]?.key} options={days.map((d) => ({ value: d.key, label: d.label }))} />
      <div className="grid grid-cols-2 gap-4">
        <Input name="start" type="time" label="Starts" defaultValue={s ? formatTime(s.starts_at) : ""} required />
        <Input name="end" type="time" label="Ends" defaultValue={s ? formatTime(s.ends_at) : ""} required />
      </div>
      <Input name="title" label="Title" defaultValue={s?.title} required maxLength={120} />
      <Select name="type" label="Type" defaultValue={s?.type ?? "word"} options={SESSION_TYPES} />
      <Select name="speaker_id" label="Speaker" optional defaultValue={s?.speaker_id ?? ""} options={[{ value: "", label: "No speaker" }, ...speakers.map((sp) => ({ value: sp.id, label: sp.name }))]} />
      <Input name="venue" label="Where on site" optional hint='e.g. "Main hall", "Field"' defaultValue={s?.venue} />
      <Area name="description" label="Short description" optional rows={2} defaultValue={s?.description} maxLength={500} />
      <details className="rounded-xl border-2 border-teal/15 p-4">
        <summary className="min-h-11 cursor-pointer font-semibold">Sermon details (optional)</summary>
        <div className="mt-3 space-y-4">
          <Input name="scripture" label="Scripture" optional hint='e.g. "John 15:1-17"' defaultValue={s?.scripture} />
          <Area name="notes_md" label="Notes / outline" optional rows={6} hint="Shown on the session page. Markdown allowed." defaultValue={s?.notes_md} />
          <Input name="media_url" label="Recording or podcast link" optional hint="Add after camp" defaultValue={s?.media_url} />
        </div>
      </details>
      <Check name="is_updated" label='Show an "Updated" badge' hint="Use this when you change a session during camp, so campers notice." defaultChecked={s?.is_updated || markUpdated} />
    </AdminForm>
  );
}
