"use client";
import { AdminForm, Check, Input, Select } from "@/components/admin/form";
import type { AdminState } from "@/lib/admin/state";

type Album = { title: string; slug: string; event_id: string | null; published: boolean };

export function AlbumForm({ action, album, events }: { action: (s: AdminState, fd: FormData) => Promise<AdminState>; album?: Album; events: { id: string; name: string }[] }) {
  return (
    <AdminForm action={action} submitLabel={album ? "Save" : "Create album"}>
      <Input name="title" label="Title" defaultValue={album?.title} maxLength={120} />
      <Input name="slug" label="Web address" hint="e.g. summer-camp-2027 → /gallery/summer-camp-2027" defaultValue={album?.slug} />
      <Select name="event_id" label="Event" optional hint="Linking an event shows who must not appear in photos." defaultValue={album?.event_id ?? ""}
        options={[{ value: "", label: "None" }, ...events.map((e) => ({ value: e.id, label: e.name }))]} />
      <Check name="published" label="Published (visible on the website)" defaultChecked={album?.published} />
    </AdminForm>
  );
}
