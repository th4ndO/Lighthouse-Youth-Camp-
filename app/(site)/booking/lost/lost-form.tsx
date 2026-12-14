"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { requestBookingLink, type LostState } from "./actions";

const inputCls = "mt-1.5 block h-12 w-full rounded-xl border-2 border-teal/25 bg-white px-4 text-lg focus:border-teal focus:outline-none focus:ring-4 focus:ring-mustard";

export function LostForm() {
  const [state, action, pending] = useActionState<LostState, FormData>(requestBookingLink, {});
  if (state.ok) return <p role="status" className="card text-lg font-semibold">✓ {state.ok}</p>;
  return (
    <form action={action} className="card space-y-4">
      <div>
        <label htmlFor="email" className="block font-semibold">Email you registered with</label>
        <input id="email" name="email" type="email" autoComplete="email" required className={inputCls} />
      </div>
      <div>
        <label htmlFor="reference" className="block font-semibold">Booking reference</label>
        <p className="text-sm">On your registration email or bank payment, e.g. LYC27-0042</p>
        <input id="reference" name="reference" required autoCapitalize="characters" className={`${inputCls} uppercase`} />
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Email me a new link"}</Button>
      {state.error && <p role="alert" className="font-semibold">⚠ {state.error}</p>}
    </form>
  );
}
