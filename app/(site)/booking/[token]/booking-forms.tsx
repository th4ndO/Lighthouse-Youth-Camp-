"use client";
import { useActionState, useState } from "react";
import { Check as CheckIcon, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { acceptOffer, cancelBooking, resendConsent, updateDetails, uploadPop, type ActionState } from "./actions";

function Msg({ s }: { s: ActionState }) {
  if (s.error) return <p role="alert" className="mt-2 font-semibold">⚠ {s.error}</p>;
  if (s.ok) return <p role="status" className="mt-2 flex items-center gap-1 font-semibold"><CheckIcon aria-hidden className="size-4" /> {s.ok}</p>;
  return null;
}

export function PopForm({ token, hasPop }: { token: string; hasPop: boolean }) {
  const [state, action, pending] = useActionState(uploadPop.bind(null, token), {});
  return (
    <form action={action} className="mt-3">
      <label className="block font-semibold" htmlFor="pop">{hasPop ? "Upload a new proof of payment" : "Upload proof of payment"}</label>
      <p className="text-sm">PDF, JPG or PNG, up to 5 MB. A screenshot from your banking app is fine.</p>
      <input id="pop" name="file" type="file" accept="application/pdf,image/jpeg,image/png" required
        className="mt-2 block w-full rounded-xl border-2 border-teal/25 bg-white p-2 file:mr-3 file:min-h-11 file:rounded-full file:border-0 file:bg-teal file:px-4 file:font-semibold file:text-cream" />
      <Button type="submit" className="mt-3" disabled={pending}><Upload aria-hidden /> {pending ? "Uploading…" : "Upload"}</Button>
      <Msg s={state} />
    </form>
  );
}

export function AcceptOffer({ token }: { token: string }) {
  const [state, setState] = useState<ActionState>({});
  const [pending, setPending] = useState(false);
  return (
    <div>
      <Button size="lg" disabled={pending} onClick={async () => { setPending(true); setState(await acceptOffer(token)); setPending(false); }}>
        Take my spot
      </Button>
      <Msg s={state} />
    </div>
  );
}

export function ResendConsent({ token }: { token: string }) {
  const [state, setState] = useState<ActionState>({});
  return (
    <div>
      <Button variant="outline" size="sm" onClick={async () => setState(await resendConsent(token))}>Resend the email</Button>
      <Msg s={state} />
    </div>
  );
}

type Details = { phone: string; email: string; cell_group: string; tshirt_size: string; emergency_name: string; emergency_relation: string; emergency_phone: string };

export function EditDetails({ token, d }: { token: string; d: Details }) {
  const [state, action, pending] = useActionState(updateDetails.bind(null, token), {});
  const input = "mt-1 block h-12 w-full rounded-xl border-2 border-teal/25 bg-white px-4 text-lg";
  const F = ({ name, label, type = "text" }: { name: keyof Details; label: string; type?: string }) => (
    <label className="block font-semibold">
      {label}
      <input name={name} type={type} defaultValue={d[name]} className={input} />
    </label>
  );
  return (
    <form action={action} className="mt-3 space-y-4">
      <F name="phone" label="Cellphone" type="tel" />
      <F name="email" label="Email" type="email" />
      <F name="cell_group" label="Cell group" />
      <label className="block font-semibold">
        T-shirt size
        <select name="tshirt_size" defaultValue={d.tshirt_size} className={input}>
          {["XS", "S", "M", "L", "XL", "XXL", "XXXL"].map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <F name="emergency_name" label="Emergency contact" />
      <F name="emergency_relation" label="Relationship" />
      <F name="emergency_phone" label="Emergency number" type="tel" />
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
      <Msg s={state} />
    </form>
  );
}

export function CancelForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(cancelBooking.bind(null, token), {});
  return (
    <form action={action} className="mt-3 space-y-3">
      <label className="flex items-start gap-3">
        <input type="checkbox" name="confirm" value="yes" className="mt-1 size-5 accent-[#264653]" />
        <span>Yes, cancel my booking. I understand my spot may go to someone on the waitlist.</span>
      </label>
      <Button type="submit" variant="outline" disabled={pending}>{pending ? "Cancelling…" : "Cancel booking"}</Button>
      <p className="text-sm">Already paid? Contact us about a refund.</p>
      <Msg s={state} />
    </form>
  );
}
