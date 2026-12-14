"use client";
import { AdminForm, Area } from "@/components/admin/form";
import { Honeypot } from "@/components/forms/honeypot";
import type { AdminState } from "@/lib/admin/state";

const RATINGS = [
  { v: 5, label: "Loved it" },
  { v: 4, label: "Really good" },
  { v: 3, label: "OK" },
  { v: 2, label: "Not great" },
  { v: 1, label: "Didn't enjoy it" },
];

function Radios({ name, legend, options }: { name: string; legend: string; options: { v: string | number; label: string }[] }) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <div className="mt-2 grid gap-2">
        {options.map((o) => (
          <label key={o.v} className="flex min-h-11 items-center gap-3 rounded-xl border-2 border-teal/20 bg-white px-4 has-[:checked]:border-teal has-[:checked]:bg-teal/5">
            <input type="radio" name={name} value={o.v} className="size-5 accent-[#264653]" />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function FeedbackForm({ action }: { action: (s: AdminState, fd: FormData) => Promise<AdminState> }) {
  return (
    <div className="card">
      <AdminForm action={action} submitLabel="Send feedback" pendingLabel="Sending…" doneLabel="Done">
        <Radios name="rating" legend="Overall, how was it?" options={RATINGS.map((r) => ({ v: r.v, label: `${r.v} - ${r.label}` }))} />
        <Area name="highlight" label="What was the highlight for you?" optional rows={3} maxLength={1000} />
        <Area name="improve" label="What should we do better?" optional rows={3} maxLength={1000} />
        <Radios name="come_back" legend="Would you come again? (optional)" options={[{ v: "yes", label: "Yes" }, { v: "maybe", label: "Maybe" }, { v: "no", label: "No" }]} />
        <Honeypot />
      </AdminForm>
    </div>
  );
}
