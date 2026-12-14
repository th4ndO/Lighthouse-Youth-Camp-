"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Status } from "@/components/admin/form";
import type { HealthResult } from "../actions";

export function HealthViewer({ action }: { action: (s: HealthResult, fd: FormData) => Promise<HealthResult> }) {
  const [state, run, pending] = useActionState(action, {});
  if (state.health !== undefined) {
    const h = state.health;
    if (!h) return <p>No health information was given.</p>;
    const rows: [string, string | null][] = [["Allergies", h.allergies], ["Dietary", h.dietary], ["Medical conditions", h.medical], ["Medication", h.medication], ["Other notes", h.notes]];
    return (
      <dl className="grid gap-2 sm:grid-cols-[180px_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-semibold">{k}</dt>
            <dd className="whitespace-pre-wrap">{v || "None"}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <form action={run} className="space-y-3">
      <p className="text-sm">This is private medical information. Every view is logged with your name and reason.</p>
      <label className="block">
        <span className="block font-semibold">Why do you need it?</span>
        <input name="reason" required minLength={3} maxLength={200} placeholder="e.g. Planning meals, first-aid briefing" className="mt-1.5 h-12 w-full rounded-xl border-2 border-teal/25 bg-white px-3" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="outline" disabled={pending}>{pending ? "Loading…" : "Show health info"}</Button>
        <Status state={state} />
      </div>
    </form>
  );
}
