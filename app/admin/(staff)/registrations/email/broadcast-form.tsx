"use client";
import { AdminForm, Area, Check, Input, Select } from "@/components/admin/form";
import { sendBroadcast } from "./actions";
import { AUDIENCE_LABEL } from "./audience";

export function BroadcastForm({ eventId, counts }: { eventId: string; counts: Record<keyof typeof AUDIENCE_LABEL, number> }) {
  return (
    <AdminForm action={sendBroadcast} submitLabel="Send email" pendingLabel="Sending…">
      <input type="hidden" name="event_id" value={eventId} />
      <Select name="audience" label="Send to" defaultValue="active"
        options={(Object.keys(AUDIENCE_LABEL) as (keyof typeof AUDIENCE_LABEL)[]).map((k) => ({ value: k, label: `${AUDIENCE_LABEL[k]} (${counts[k]})` }))} />
      <Input name="subject" label="Subject" maxLength={120} />
      <Area name="message" label="Message" rows={8} hint="Plain text. Leave an empty line between paragraphs. Don't include anyone's private details." />
      <Input name="link" label="Button link" optional hint="Defaults to the event page. A path like /events/... or a full https:// link." />
      <Check name="confirm" label="I've checked the message and who it goes to" />
    </AdminForm>
  );
}
