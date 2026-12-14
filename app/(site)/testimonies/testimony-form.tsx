"use client";
import { useState } from "react";
import { AdminForm, Area, Check, Input } from "@/components/admin/form";
import { Honeypot } from "@/components/forms/honeypot";
import { sendTestimony } from "./actions";

export function TestimonyForm() {
  const [k, setK] = useState(0);
  return (
    <div key={k} className="card">
      <AdminForm action={sendTestimony} submitLabel="Send my story" pendingLabel="Sending…" doneLabel="Share another" onDone={() => setK(k + 1)}>
        <Input name="name" label="First name" hint="Or write 'Anonymous'. This shows with your story." maxLength={40} />
        <Area name="body" label="What did God do?" rows={6} maxLength={3000} />
        <Check name="agree" label="You may publish this on the website" hint="A leader reads every story first and may shorten it." />
        <Honeypot />
      </AdminForm>
    </div>
  );
}
