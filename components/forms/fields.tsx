"use client";
import { useId } from "react";
import { cn } from "@/lib/utils";

const inputCls =
  "mt-1.5 block h-12 w-full rounded-xl border-2 bg-white px-4 text-lg text-teal placeholder:text-teal/50 focus:border-teal focus:outline-none focus:ring-4 focus:ring-mustard";

type Base = { label: string; error?: string; hint?: string; optional?: boolean; className?: string };

export function TextField({
  label, error, hint, optional, className, value, onChange, type = "text", ...rest
}: Base & { value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-semibold">
        {label} {optional && <span className="font-normal">(optional)</span>}
      </label>
      {hint && <p id={`${id}-h`} className="text-sm">{hint}</p>}
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={[hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined}
        className={cn(inputCls, error ? "border-coral-deep" : "border-teal/25")}
        {...rest}
      />
      {error && <p id={`${id}-e`} className="mt-1 font-semibold text-teal" role="alert">⚠ {error}</p>}
    </div>
  );
}

export function TextArea({ label, error, hint, optional, value, onChange, ...rest }: Base & { value: string; onChange: (v: string) => void; placeholder?: string; maxLength?: number }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label} {optional && <span className="font-normal">(optional)</span>}
      </label>
      {hint && <p className="text-sm">{hint}</p>}
      <textarea
        id={id}
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={cn(inputCls, "h-auto py-3", error ? "border-coral-deep" : "border-teal/25")}
        {...rest}
      />
      {error && <p className="mt-1 font-semibold" role="alert">⚠ {error}</p>}
    </div>
  );
}

export function Choice<T extends string>({
  label, options, value, onChange, error, columns = 3,
}: { label: string; options: readonly { value: T; label: string }[]; value: T | ""; onChange: (v: T) => void; error?: string; columns?: number }) {
  return (
    <fieldset>
      <legend className="font-semibold">{label}</legend>
      <div className="mt-1.5 grid gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 px-2 text-center font-semibold has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-mustard",
              value === o.value ? "border-teal bg-teal text-cream" : "border-teal/25 bg-white",
            )}
          >
            <input type="radio" className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
      {error && <p className="mt-1 font-semibold" role="alert">⚠ {error}</p>}
    </fieldset>
  );
}

export function Check({ label, checked, onChange, error, children }: { label: React.ReactNode; checked: boolean; onChange: (v: boolean) => void; error?: string; children?: React.ReactNode }) {
  return (
    <div>
      <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border-2 border-teal/15 bg-white px-4 py-3 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-mustard">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[#264653]" />
        <span>
          {label}
          {children}
        </span>
      </label>
      {error && <p className="mt-1 font-semibold" role="alert">⚠ {error}</p>}
    </div>
  );
}
