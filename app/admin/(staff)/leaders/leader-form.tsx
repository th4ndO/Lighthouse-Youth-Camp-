import { AdminForm, Area, Check, ImageField, Input } from "@/components/admin/form";
import type { AdminState } from "@/lib/admin/state";
import type { Leader } from "@/lib/data/types";

export function LeaderForm({ leader, action }: { leader?: Leader; action: (s: AdminState, fd: FormData) => Promise<AdminState> }) {
  const l = leader;
  return (
    <AdminForm action={action} submitLabel={l ? "Save changes" : "Add leader"} encType="multipart/form-data" className="card">
      <Input name="name" label="Name" defaultValue={l?.name} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input name="role" label="Role" hint='e.g. "Senior Pastor" or "Youth Leader"' defaultValue={l?.role} required />
        <Input name="sort_order" label="Order" type="number" min={0} max={999} hint="Lower numbers show first" defaultValue={l?.sort_order ?? 0} />
      </div>
      <Check name="is_lead" label="Main leader / pastor" hint="Shown large at the top of the leaders section. Only one person can have this." defaultChecked={l?.is_lead} />
      <Area name="bio" label="Short bio" optional rows={5} hint="A few friendly sentences." defaultValue={l?.bio} />
      <ImageField name="photo" label="Photo" defaultValue={l?.photo} />
      <p className="text-sm">Only use a photo the person has agreed to share.</p>
    </AdminForm>
  );
}
