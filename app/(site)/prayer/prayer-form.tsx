"use client";
import { useState } from "react";
import { AdminForm, Area, Check, Input } from "@/components/admin/form";
import { Honeypot } from "@/components/forms/honeypot";
import { sendPrayer } from "./actions";

export function PrayerForm() {
  const [k, setK] = useState(0);
  return (
    <div key={k} className="card">
      <AdminForm action={sendPrayer} submitLabel="Send prayer request" pendingLabel="Sending…" doneLabel="Send another" onDone={() => setK(k + 1)}>
        <Area name="body" label="What can we pray for?" rows={5} maxLength={1000} hint="Please don't include other people's private details." />
        <Input name="name" label="Your first name" optional hint="Leave blank to stay anonymous." maxLength={40} />
        <Check name="share_publicly" label="You may share this on the prayer wall" hint="Only if a leader approves it. Your name shows as you typed it (or not at all)." />
        <Honeypot />
      </AdminForm>
    </div>
  );
}
