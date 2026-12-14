"use client";
import { AdminForm, Area, Check, Input } from "@/components/admin/form";
import type { AdminState } from "@/lib/admin/state";

export function PollForm({ action }: { action: (s: AdminState, fd: FormData) => Promise<AdminState> }) {
  return (
    <AdminForm action={action} submitLabel="Add poll">
      <Input name="question" label="Question" maxLength={200} />
      <Area name="options" label="Options" hint="One per line, 2 to 6." rows={4} />
      <Check name="show_results" label="Show results" hint="People see results after voting, and on the screen." defaultChecked />
      <Check name="open_now" label="Open it now" />
    </AdminForm>
  );
}
