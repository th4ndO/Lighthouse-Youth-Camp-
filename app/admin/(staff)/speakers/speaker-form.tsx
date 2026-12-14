import { AdminForm, Area, ImageField, Input } from "@/components/admin/form";
import type { AdminState } from "@/lib/admin/state";
import type { Speaker } from "@/lib/data/types";

export function SpeakerForm({ speaker, action }: { speaker?: Speaker; action: (s: AdminState, fd: FormData) => Promise<AdminState> }) {
  const s = speaker;
  return (
    <AdminForm action={action} submitLabel={s ? "Save changes" : "Add speaker"} encType="multipart/form-data" className="card">
      <Input name="name" label="Name" defaultValue={s?.name} required />
      <Input name="slug" label="Web address" hint="Lowercase with dashes, e.g. thabo-mokoena" defaultValue={s?.slug} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input name="title" label="Title" optional hint='e.g. "Youth Pastor"' defaultValue={s?.title} />
        <Input name="church" label="Church" optional defaultValue={s?.church} />
      </div>
      <Area name="bio" label="Bio" optional rows={6} hint="Markdown allowed: **bold**, *italic*, links." defaultValue={s?.bio} />
      <ImageField name="photo" label="Photo" defaultValue={s?.photo} />
      <p className="text-sm">Only use a photo the speaker has agreed to share.</p>
    </AdminForm>
  );
}
