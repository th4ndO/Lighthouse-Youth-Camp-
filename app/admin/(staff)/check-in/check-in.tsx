"use client";
import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAY_LABEL } from "@/lib/admin/labels";
import { formatTime } from "@/lib/utils";
import { lookup, mark, type CheckinRow } from "./actions";
import { Scanner } from "./scanner";

/** The QR encodes only the booking reference, e.g. LYC27-0042. */
const REF = /^[A-Z0-9]{2,8}\d{2}-\d{4}$/;

function Person({ r, onChange }: { r: CheckinRow; onChange: (r: CheckinRow) => void }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const toggle = (arrived: boolean) =>
    start(async () => {
      const res = await mark(r.id, arrived);
      if (res.error) setErr(res.error);
      else onChange({ ...r, checked_in_at: res.at ?? null });
    });
  const warn =
    r.status === "pending"
      ? "Not confirmed yet: payment or parent consent is missing. Check with an admin."
      : r.payment_status === "unpaid" || r.payment_status === "deposit"
        ? `Payment: ${PAY_LABEL[r.payment_status]}. Collect the balance or check with an admin.`
        : null;
  return (
    <div className={`card ${r.checked_in_at ? "ring-4 ring-sage" : ""}`}>
      <p className="text-2xl font-bold">{r.first_name} {r.last_name}</p>
      <p className="font-mono">{r.reference}</p>
      {warn && <p className="mt-2 rounded-xl bg-mustard px-3 py-2 font-semibold">{warn}</p>}
      {r.checked_in_at ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="flex items-center gap-2 text-xl font-bold"><CheckCircle2 aria-hidden className="size-7" /> Arrived {formatTime(r.checked_in_at)}</p>
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => toggle(false)}>Undo</Button>
        </div>
      ) : (
        <Button size="lg" className="mt-3 w-full" disabled={pending} onClick={() => toggle(true)}>{pending ? "Saving…" : "Mark arrived"}</Button>
      )}
      {err && <p role="alert" className="mt-2 font-semibold">⚠ {err}</p>}
    </div>
  );
}

export function CheckIn({ eventId }: { eventId: string }) {
  const [scanned, setScanned] = useState<CheckinRow | null>(null);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CheckinRow[] | null>(null);
  const [pending, start] = useTransition();

  const onCode = (text: string) => {
    const ref = text.trim().toUpperCase();
    if (!REF.test(ref)) return setMessage("That QR code isn't a camp ticket.");
    start(async () => {
      const res = await lookup(eventId, ref);
      if (res.error) return setMessage(res.error);
      const r = res.rows?.find((x) => x.reference === ref);
      setMessage(r ? "" : `No active booking ${ref} for this event. It may be cancelled, on the waitlist, or for another event.`);
      setScanned(r ?? null);
    });
  };

  return (
    <div className="space-y-6">
      <section>
        <Scanner onCode={onCode} paused={!!scanned && !scanned.checked_in_at} />
        <div aria-live="polite" className="mt-3 space-y-3">
          {pending && <p>Looking up…</p>}
          {message && <p role="alert" className="card font-semibold">⚠ {message}</p>}
          {scanned && (
            <>
              <Person r={scanned} onChange={setScanned} />
              <Button variant="outline" onClick={() => setScanned(null)}>Next ticket</Button>
            </>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-3xl">Search by name</h2>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await lookup(eventId, query);
              setResults(res.rows ?? []);
              setMessage(res.error ?? "");
            });
          }}
        >
          <label htmlFor="q" className="sr-only">Name or reference</label>
          <input id="q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or reference" className="h-12 min-w-0 grow rounded-xl border-2 border-teal/25 bg-white px-3 text-lg" />
          <Button type="submit" variant="secondary" disabled={pending}>Search</Button>
        </form>
        {results && (
          <div className="mt-3 space-y-3">
            {results.length === 0 && <p className="card">Nobody found. Check the spelling, or they may not be registered.</p>}
            {results.map((r) => (
              <Person key={r.id} r={r} onChange={(n) => setResults(results.map((x) => (x.id === n.id ? n : x)))} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
