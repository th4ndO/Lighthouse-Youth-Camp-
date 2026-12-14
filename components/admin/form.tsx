"use client";
import { createContext, useContext, useId, useState, useTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AdminState } from "@/lib/admin/state";
import { shrinkImagesIn } from "@/lib/client/shrink-image";

const Ctx = createContext<AdminState>({});

/**
 * Admin form. Submits through a transition (not the native form action) so React
 * doesn't reset what the person typed when validation fails.
 */
export function AdminForm({
  action, children, submitLabel = "Save", pendingLabel = "Saving…", className, encType, doneLabel, onDone,
}: {
  action: (s: AdminState, fd: FormData) => Promise<AdminState>;
  children: React.ReactNode;
  submitLabel?: string;
  pendingLabel?: string;
  className?: string;
  encType?: "multipart/form-data";
  /** Public forms: on success, replace the form with the message and this button (which calls onDone). */
  doneLabel?: string;
  onDone?: () => void;
}) {
  const [state, run, pending] = useActionState(action, {});
  const [, start] = useTransition();
  if (doneLabel && state.ok) {
    return (
      <div className={cn("space-y-4", className)}>
        <p role="status" className="text-lg font-semibold">✓ {state.ok}</p>
        {onDone && <Button type="button" variant="outline" onClick={onDone}>{doneLabel}</Button>}
      </div>
    );
  }
  return (
    <form
      encType={encType}
      className={cn("space-y-5", className)}
      onSubmit={(e) => {
        e.preventDefault();
        // Resize big photos first, then dispatch inside a (synchronous) transition.
        shrinkImagesIn(new FormData(e.currentTarget)).then((fd) => start(() => run(fd)));
      }}
    >
      <Ctx.Provider value={state}>{children}</Ctx.Provider>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button type="submit" disabled={pending}>{pending ? pendingLabel : submitLabel}</Button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function Status({ state }: { state: AdminState }) {
  if (state.error) return <p role="alert" className="font-semibold">⚠ {state.error}</p>;
  if (state.ok) return <p role="status" className="font-semibold">✓ {state.ok}</p>;
  return null;
}

const inputCls =
  "mt-1.5 block w-full rounded-xl border-2 bg-white px-4 text-base text-teal placeholder:text-teal/50 focus:border-teal focus:outline-none focus:ring-4 focus:ring-mustard";

type FieldProps = { name: string; label: string; hint?: string; optional?: boolean; className?: string };

function Label({ id, label, optional }: { id: string; label: string; optional?: boolean }) {
  return (
    <label htmlFor={id} className="block font-semibold">
      {label} {optional && <span className="font-normal">(optional)</span>}
    </label>
  );
}

function useField(name: string) {
  const state = useContext(Ctx);
  return state.fields?.[name];
}

function Err({ id, error }: { id: string; error?: string }) {
  return error ? <p id={`${id}-e`} role="alert" className="mt-1 font-semibold">⚠ {error}</p> : null;
}

export function Input({
  name, label, hint, optional, className, defaultValue, type = "text", ...rest
}: FieldProps & { defaultValue?: string | number | null } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "defaultValue">) {
  const id = useId();
  const error = useField(name);
  return (
    <div className={className}>
      <Label id={id} label={label} optional={optional} />
      {hint && <p id={`${id}-h`} className="text-sm">{hint}</p>}
      <input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        aria-invalid={!!error}
        aria-describedby={[hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined}
        className={cn(inputCls, "h-12", error ? "border-coral-deep" : "border-teal/25")}
        {...rest}
      />
      <Err id={id} error={error} />
    </div>
  );
}

export function Area({
  name, label, hint, optional, className, defaultValue, rows = 4, ...rest
}: FieldProps & { defaultValue?: string | null; rows?: number } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "name" | "defaultValue">) {
  const id = useId();
  const error = useField(name);
  return (
    <div className={className}>
      <Label id={id} label={label} optional={optional} />
      {hint && <p id={`${id}-h`} className="text-sm">{hint}</p>}
      <textarea
        id={id}
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? ""}
        aria-invalid={!!error}
        aria-describedby={[hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined}
        className={cn(inputCls, "py-3", error ? "border-coral-deep" : "border-teal/25")}
        {...rest}
      />
      <Err id={id} error={error} />
    </div>
  );
}

export function Select({
  name, label, hint, optional, className, defaultValue, options,
}: FieldProps & { defaultValue?: string | null; options: readonly { value: string; label: string }[] }) {
  const id = useId();
  const error = useField(name);
  return (
    <div className={className}>
      <Label id={id} label={label} optional={optional} />
      {hint && <p id={`${id}-h`} className="text-sm">{hint}</p>}
      <select
        id={id}
        name={name}
        defaultValue={defaultValue ?? ""}
        aria-invalid={!!error}
        className={cn(inputCls, "h-12", error ? "border-coral-deep" : "border-teal/25")}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <Err id={id} error={error} />
    </div>
  );
}

export function Check({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked?: boolean }) {
  const id = useId();
  const error = useField(name);
  return (
    <div>
      <label htmlFor={id} className="flex min-h-11 items-start gap-3">
        <input id={id} name={name} type="checkbox" defaultChecked={defaultChecked} className="mt-1 size-5 shrink-0 accent-[#264653]" />
        <span>
          <span className="font-semibold">{label}</span>
          {hint && <span className="block text-sm">{hint}</span>}
        </span>
      </label>
      <Err id={id} error={error} />
    </div>
  );
}

/** URL text box plus an optional upload. The upload wins if both are given. */
export function ImageField({ name, label, defaultValue }: { name: string; label: string; defaultValue?: string | null }) {
  const id = useId();
  const error = useField(name);
  const [preview, setPreview] = useState(defaultValue ?? "");
  return (
    <fieldset className="rounded-xl border-2 border-teal/15 p-4">
      <legend className="px-1 font-semibold">{label} <span className="font-normal">(optional)</span></legend>
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="mb-3 h-32 w-auto rounded-lg object-cover" />
      )}
      <label htmlFor={`${id}-f`} className="block text-sm font-semibold">Upload a JPG, PNG or WebP (big photos are resized automatically)</label>
      <input
        id={`${id}-f`}
        name={`${name}_file`}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setPreview(URL.createObjectURL(f));
        }}
        className="mt-1 block w-full text-sm file:mr-3 file:min-h-11 file:rounded-full file:border-0 file:bg-teal file:px-4 file:font-semibold file:text-cream"
      />
      <label htmlFor={id} className="mt-3 block text-sm font-semibold">…or keep the current image link</label>
      <input
        id={id}
        name={name}
        type="text"
        defaultValue={defaultValue ?? ""}
        placeholder="https://…"
        onChange={(e) => setPreview(e.target.value)}
        aria-invalid={!!error}
        className={cn(inputCls, "h-11", error ? "border-coral-deep" : "border-teal/25")}
      />
      <Err id={id} error={error} />
    </fieldset>
  );
}

/** A one-button form (publish, duplicate, delete...) with an optional "are you sure?" prompt. */
export function ActionButton({
  action, label, confirm, variant = "outline", pendingLabel,
}: {
  action: () => Promise<AdminState | void>;
  label: string;
  confirm?: string;
  variant?: "outline" | "primary" | "secondary" | "ghost";
  pendingLabel?: string;
}) {
  const [state, setState] = useState<AdminState>({});
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant={variant}
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          start(async () => setState((await action()) ?? {}));
        }}
      >
        {pending ? pendingLabel ?? "Working…" : label}
      </Button>
      <Status state={state} />
    </span>
  );
}
