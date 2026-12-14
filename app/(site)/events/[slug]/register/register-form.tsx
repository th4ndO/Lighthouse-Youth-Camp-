"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Check, Choice, TextArea, TextField } from "@/components/forms/fields";
import { ageOn } from "@/lib/events/status";
import { formatRand } from "@/lib/format";
import {
  agreeSchema, camperSchema, emergencySchema, fieldErrors, GENDERS, guardianSchema, healthSchema, TSHIRT_SIZES,
} from "@/lib/validation/registration";
import { submitRegistration } from "./actions";

type Ev = { slug: string; name: string; starts_at: string; price_cents: number; deposit_cents: number | null; allow_pay_at_gate: boolean; included: string | null; full: boolean };
type Bank = { bankName: string; accountName: string; accountNumber: string; branchCode: string; accountType: string };

const empty = {
  camper: { first_name: "", last_name: "", dob: "", gender: "" as string, phone: "", email: "", church_choice: "lcc" as "lcc" | "visitor", home_church: "", cell_group: "", tshirt_size: "" as string },
  emergency: { emergency_name: "", emergency_relation: "", emergency_phone: "" },
  health: { allergies: "", dietary: "", medical: "", medication: "", notes: "" },
  guardian: { name: "", phone: "", email: "", consent_attend: false, consent_medical: false, consent_conduct: false, consent_media: null as boolean | null },
  agree: { agree_conduct: false, agree_privacy: false },
};
type Values = typeof empty;
type StepId = "camper" | "emergency" | "health" | "guardian" | "payment" | "review";

const TITLES: Record<StepId, string> = {
  camper: "About you",
  emergency: "Emergency contact",
  health: "Health",
  guardian: "Parent or guardian",
  payment: "Payment",
  review: "Check and send",
};

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => string; reset: (id?: string) => void };
  }
}

export function RegisterForm({ event, church, bank, turnstileSiteKey }: { event: Ev; church: string; bank: Bank; turnstileSiteKey: string }) {
  const storeKey = `lyc-register:${event.slug}`;
  const router = useRouter();
  const [values, setValues] = useState<Values>(empty);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const loaded = useRef(false);

  // Progress survives a refresh, but only for this browser tab (sessionStorage), and is cleared on submit.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storeKey) ?? "null");
      if (saved?.values) {
        setValues({ ...empty, ...saved.values });
        setStep(saved.step ?? 0);
      }
    } catch {}
    loaded.current = true;
  }, [storeKey]);
  useEffect(() => {
    if (loaded.current) sessionStorage.setItem(storeKey, JSON.stringify({ values, step }));
  }, [values, step, storeKey]);

  const age = values.camper.dob && /^\d{4}-\d{2}-\d{2}$/.test(values.camper.dob) ? ageOn(values.camper.dob, event.starts_at) : null;
  const minor = age !== null && age < 18;
  const steps = useMemo<StepId[]>(
    () => ["camper", "emergency", "health", ...(minor ? (["guardian"] as const) : []), "payment", "review"],
    [minor],
  );
  const current = steps[Math.min(step, steps.length - 1)];

  useEffect(() => {
    headingRef.current?.focus();
  }, [current]);

  const set = <K extends keyof Values>(section: K, field: keyof Values[K]) => (v: unknown) => {
    setValues((s) => ({ ...s, [section]: { ...s[section], [field]: v } }));
    setErrors((e) => {
      const { [`${String(section)}.${String(field)}`]: _, ...rest } = e;
      return rest;
    });
  };
  const err = (path: string) => errors[path];

  function validate(id: StepId) {
    const map = { camper: camperSchema, emergency: emergencySchema, health: healthSchema, guardian: guardianSchema, review: agreeSchema } as const;
    if (id === "payment") return true;
    const section = id === "review" ? "agree" : id;
    const r = map[id].safeParse(values[section as keyof Values]);
    if (r.success) return true;
    setErrors(Object.fromEntries(Object.entries(fieldErrors(r.error)).map(([k, v]) => [`${section}.${k}`, v])));
    return false;
  }

  function next() {
    setFormError("");
    if (!validate(current)) {
      setFormError("Please fix the highlighted fields.");
      return;
    }
    setStep((s) => Math.min(s + 1, steps.length - 1));
    window.scrollTo({ top: 0 });
  }
  function back() {
    setFormError("");
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0 });
  }

  async function submit() {
    if (!validate("review")) return setFormError("Please tick both boxes to continue.");
    setSubmitting(true);
    setFormError("");
    const res = await submitRegistration({
      event_slug: event.slug,
      camper: values.camper,
      emergency: values.emergency,
      health: values.health,
      guardian: minor ? { ...values.guardian, consent_media: values.guardian.consent_media === true } : null,
      agree: values.agree,
      turnstile_token: turnstileToken || undefined,
    }).catch(() => ({ ok: false as const, error: "Couldn't reach the server. Check your signal and try again." }));
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error);
      if ("fields" in res && res.fields) {
        setErrors(res.fields);
        const firstBad = steps.findIndex((s) => Object.keys(res.fields!).some((k) => k.startsWith(s === "review" ? "agree" : s)));
        if (firstBad >= 0) setStep(firstBad);
      }
      window.turnstile?.reset();
      return;
    }
    sessionStorage.removeItem(storeKey);
    if (res.preview) return setPreview(true);
    router.push(res.bookingUrl);
  }

  // Turnstile widget on the last step, only if configured.
  const tsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (current !== "review" || !turnstileSiteKey || !tsRef.current) return;
    const el = tsRef.current;
    const render = () => window.turnstile?.render(el, { sitekey: turnstileSiteKey, callback: (t: string) => setTurnstileToken(t) });
    if (window.turnstile) return void render();
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = render;
    document.head.appendChild(s);
  }, [current, turnstileSiteKey]);

  if (preview) {
    return (
      <div className="card mt-8 text-center">
        <h2 className="text-3xl">That worked!</h2>
        <p className="mt-2">In preview mode nothing is saved. Once the database is connected, this is where the camper gets their booking reference and QR code.</p>
        <Button asChild className="mt-5"><Link href={`/events/${event.slug}`}>Back to the event</Link></Button>
      </div>
    );
  }

  const c = values.camper, g = values.guardian, h = values.health, em = values.emergency;
  const due = event.deposit_cents ?? event.price_cents;

  return (
    <div className="mt-6">
      {/* Progress */}
      <div aria-hidden className="flex gap-1.5">
        {steps.map((s, i) => (
          <span key={s} className={`h-2 flex-1 rounded-full ${i <= step ? "bg-teal" : "bg-teal/15"}`} />
        ))}
      </div>
      <p className="mt-2 text-sm font-semibold">Step {step + 1} of {steps.length}</p>
      <h2 ref={headingRef} tabIndex={-1} className="mt-1 text-4xl focus:outline-none">{TITLES[current]}</h2>
      {event.full && <p className="mt-3 rounded-xl bg-mustard px-4 py-3 font-semibold">This event is full. You&apos;re joining the waitlist.</p>}

      <form
        className="mt-6 space-y-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (current === "review") submit();
          else next();
        }}
      >
        {current === "camper" && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField label="First name" autoComplete="given-name" value={c.first_name} onChange={set("camper", "first_name")} error={err("camper.first_name")} />
              <TextField label="Surname" autoComplete="family-name" value={c.last_name} onChange={set("camper", "last_name")} error={err("camper.last_name")} />
            </div>
            <TextField label="Date of birth" type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} value={c.dob} onChange={set("camper", "dob")} error={err("camper.dob")}
              hint={age !== null ? `You'll be ${age} at camp${minor ? ", so we'll ask for a parent or guardian too." : "."}` : undefined} />
            <Choice label="Gender" options={GENDERS} value={c.gender as never} onChange={set("camper", "gender")} error={err("camper.gender")} />
            <TextField label="Cellphone" type="tel" inputMode="tel" autoComplete="tel" value={c.phone} onChange={set("camper", "phone")} error={err("camper.phone")} />
            <TextField label="Email" type="email" inputMode="email" autoComplete="email" hint="Your booking link and ticket are sent here." value={c.email} onChange={set("camper", "email")} error={err("camper.email")} />
            <Choice label="Home church" columns={2} options={[{ value: "lcc", label: church }, { value: "visitor", label: "Another church / visitor" }] as const} value={c.church_choice} onChange={set("camper", "church_choice")} />
            {c.church_choice === "visitor" && <TextField label="Which church?" optional value={c.home_church} onChange={set("camper", "home_church")} error={err("camper.home_church")} />}
            <TextField label="Cell group" optional value={c.cell_group} onChange={set("camper", "cell_group")} error={err("camper.cell_group")} />
            <Choice label="T-shirt size" columns={4} options={TSHIRT_SIZES.map((s) => ({ value: s, label: s }))} value={c.tshirt_size as never} onChange={set("camper", "tshirt_size")} error={err("camper.tshirt_size")} />
          </>
        )}

        {current === "emergency" && (
          <>
            <p>Who should we call if something happens at camp?</p>
            <TextField label="Name" autoComplete="off" value={em.emergency_name} onChange={set("emergency", "emergency_name")} error={err("emergency.emergency_name")} />
            <TextField label="Relationship to you" placeholder="e.g. Mom, uncle, older sister" value={em.emergency_relation} onChange={set("emergency", "emergency_relation")} error={err("emergency.emergency_relation")} />
            <TextField label="Phone number" type="tel" inputMode="tel" value={em.emergency_phone} onChange={set("emergency", "emergency_phone")} error={err("emergency.emergency_phone")} />
          </>
        )}

        {current === "health" && (
          <>
            <p className="rounded-xl bg-sage-light px-4 py-3">
              All optional. This helps leaders keep you safe. Only the admin leaders running camp can see it, and it&apos;s deleted 30 days after the event.
            </p>
            <TextArea label="Allergies" optional placeholder="e.g. peanuts, bee stings" value={h.allergies} onChange={set("health", "allergies")} error={err("health.allergies")} />
            <TextArea label="Dietary needs" optional placeholder="e.g. vegetarian, halaal, no pork" value={h.dietary} onChange={set("health", "dietary")} error={err("health.dietary")} />
            <TextArea label="Medical conditions" optional placeholder="e.g. asthma, epilepsy" value={h.medical} onChange={set("health", "medical")} error={err("health.medical")} />
            <TextArea label="Medication you'll bring" optional value={h.medication} onChange={set("health", "medication")} error={err("health.medication")} />
            <TextArea label="Anything else leaders should know?" optional value={h.notes} onChange={set("health", "notes")} error={err("health.notes")} />
          </>
        )}

        {current === "guardian" && (
          <>
            <p>You&apos;ll be under 18 at camp, so a parent or guardian needs to give consent. We&apos;ll email them a link to confirm.</p>
            <TextField label="Parent or guardian's name" value={g.name} onChange={set("guardian", "name")} error={err("guardian.name")} />
            <TextField label="Their phone number" type="tel" inputMode="tel" value={g.phone} onChange={set("guardian", "phone")} error={err("guardian.phone")} />
            <TextField label="Their email" type="email" inputMode="email" value={g.email} onChange={set("guardian", "email")} error={err("guardian.email")} />
            <p className="font-semibold">My parent or guardian agrees that:</p>
            <Check label={`I may attend ${event.name}`} checked={g.consent_attend} onChange={set("guardian", "consent_attend")} error={err("guardian.consent_attend")} />
            <Check label="Leaders may get emergency medical treatment for me if they can't reach them" checked={g.consent_medical} onChange={set("guardian", "consent_medical")} error={err("guardian.consent_medical")} />
            <Check label={<>I will keep the <Link href="/code-of-conduct" target="_blank" className="font-semibold underline">code of conduct</Link></>} checked={g.consent_conduct} onChange={set("guardian", "consent_conduct")} error={err("guardian.consent_conduct")} />
            <Choice label="Photos and video: may I appear in camp photos the church publishes?" columns={2}
              options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] as const}
              value={g.consent_media === null ? "" : g.consent_media ? "yes" : "no"}
              onChange={(v) => set("guardian", "consent_media")(v === "yes")} error={err("guardian.consent_media")} />
            <p className="text-sm">Your parent or guardian confirms all of this themselves from the email. They can change the photo answer later.</p>
          </>
        )}

        {current === "payment" && (
          <div className="space-y-4">
            <div className="card">
              <p className="text-lg">Cost: <strong>{formatRand(event.price_cents)}</strong></p>
              {event.deposit_cents ? <p>Pay a deposit of <strong>{formatRand(event.deposit_cents)}</strong> to secure your spot, and the rest before camp.</p> : null}
              {event.included && <p className="mt-1 text-sm">Included: {event.included}</p>}
            </div>
            {event.price_cents > 0 ? (
              <>
                <p>Pay by EFT once you&apos;ve registered. Use your <strong>booking reference</strong> (you get it on the next screen) as the payment reference, then upload your proof of payment on your booking page.</p>
                <div className="card text-sm">
                  <p className="font-semibold">Bank details</p>
                  <p>{bank.bankName} · {bank.accountName}</p>
                  <p>Account {bank.accountNumber} · Branch {bank.branchCode}</p>
                  <p>Amount now: {formatRand(due)}</p>
                </div>
                {event.allow_pay_at_gate && <p>You can also pay at the gate for this event.</p>}
                <p className="text-sm">Card payments are coming soon.</p>
              </>
            ) : (
              <p>Nothing to pay. 🎉</p>
            )}
          </div>
        )}

        {current === "review" && (
          <div className="space-y-4">
            <dl className="card space-y-2">
              <Row k="Name" v={`${c.first_name} ${c.last_name}`} onEdit={() => setStep(0)} />
              <Row k="Date of birth" v={`${c.dob}${age !== null ? ` (${age} at camp)` : ""}`} onEdit={() => setStep(0)} />
              <Row k="Contact" v={`${c.phone} · ${c.email}`} onEdit={() => setStep(0)} />
              <Row k="T-shirt" v={c.tshirt_size} onEdit={() => setStep(0)} />
              <Row k="Emergency" v={`${em.emergency_name} (${em.emergency_relation}) ${em.emergency_phone}`} onEdit={() => setStep(1)} />
              <Row k="Health" v={Object.values(h).some((x) => x.trim()) ? "Added" : "Nothing added"} onEdit={() => setStep(2)} />
              {minor && <Row k="Guardian" v={`${g.name} · ${g.email}`} onEdit={() => setStep(steps.indexOf("guardian"))} />}
              <Row k="Cost" v={formatRand(event.price_cents)} />
            </dl>
            <Check label={<>I agree to the <Link href="/code-of-conduct" target="_blank" className="font-semibold underline">code of conduct</Link></>} checked={values.agree.agree_conduct} onChange={set("agree", "agree_conduct")} error={err("agree.agree_conduct")} />
            <Check label={<>I&apos;ve read the <Link href="/privacy" target="_blank" className="font-semibold underline">privacy policy</Link> and agree that my details are used to run camp</>} checked={values.agree.agree_privacy} onChange={set("agree", "agree_privacy")} error={err("agree.agree_privacy")} />
            {turnstileSiteKey && <div ref={tsRef} />}
          </div>
        )}

        {formError && <p role="alert" className="rounded-xl bg-coral/20 px-4 py-3 font-semibold">{formError}</p>}

        {/* Sits after the last field, not pinned to the screen: a pinned bar covered the fields on phones. */}
        <div className="flex gap-3 pt-2">
          {step > 0 && (
            <Button type="button" variant="outline" onClick={back} disabled={submitting}>
              <ArrowLeft aria-hidden /> Back
            </Button>
          )}
          <Button type="submit" className="flex-1" disabled={submitting || (current === "review" && !!turnstileSiteKey && !turnstileToken)}>
            {current === "review" ? (submitting ? <><Loader2 aria-hidden className="animate-spin" /> Sending…</> : event.full ? "Join the waitlist" : "Register") : <>Next <ArrowRight aria-hidden /></>}
          </Button>
        </div>
      </form>
    </div>
  );
}

function Row({ k, v, onEdit }: { k: string; v: string; onEdit?: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <dt className="text-sm font-semibold">{k}</dt>
        <dd>{v}</dd>
      </div>
      {onEdit && (
        <button type="button" onClick={onEdit} className="min-h-11 px-2 text-sm font-semibold underline">
          Edit
        </button>
      )}
    </div>
  );
}
