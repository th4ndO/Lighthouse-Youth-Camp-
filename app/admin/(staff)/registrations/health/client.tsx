"use client";
import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Status } from "@/components/admin/form";
import type { EventHealthState } from "./actions";

export function EventHealth({ action, eventId }: { action: (s: EventHealthState, fd: FormData) => Promise<EventHealthState>; eventId: string }) {
  const [state, run, pending] = useActionState(action, {});
  const rows = state.rows?.filter((r) => [r.allergies, r.dietary, r.medical, r.medication, r.notes].some((v) => v?.trim()));
  if (rows) {
    if (!rows.length) return <p className="card">Nobody gave any health or dietary information.</p>;
    return (
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full min-w-[720px] text-left">
          <thead className="border-b-2 border-teal/15 text-sm">
            <tr>{["Name", "Allergies", "Dietary", "Medical", "Medication", "Notes"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.registration_id} className="border-b border-teal/10 align-top last:border-0">
                <td className="p-3"><Link href={`/admin/registrations/${r.registration_id}`} className="font-semibold underline">{r.first_name} {r.last_name}</Link></td>
                {[r.allergies, r.dietary, r.medical, r.medication, r.notes].map((v, i) => <td key={i} className="whitespace-pre-wrap p-3">{v}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className="card space-y-4">
      <p>This is private medical information (POPIA). Every view and download is logged with your name and the reason. It&apos;s deleted automatically 30 days after the event.</p>
      <form action={run} className="space-y-3">
        <label className="block">
          <span className="block font-semibold">Why do you need it?</span>
          <input name="reason" required minLength={3} maxLength={200} placeholder="e.g. Kitchen planning, first-aid team briefing" className="mt-1.5 h-12 w-full rounded-xl border-2 border-teal/25 bg-white px-3" />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending}>{pending ? "Loading…" : "Show on screen"}</Button>
          <Button type="submit" variant="outline" formAction="/admin/registrations/export" formMethod="post" formEncType="application/x-www-form-urlencoded">
            Download CSV
          </Button>
          <Status state={state} />
        </div>
        <input type="hidden" name="event" value={eventId} />
      </form>
      <p className="text-sm">If you download it: keep the file off shared drives and delete it after camp.</p>
    </div>
  );
}
