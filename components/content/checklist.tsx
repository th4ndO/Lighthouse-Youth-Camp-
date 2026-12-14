"use client";
import { useEffect, useState } from "react";
import { Check, Printer, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Tick-off packing list. Ticks are saved on this phone (localStorage) and the list prints cleanly. */
export function Checklist({ id, items }: { id: string; items: string[] }) {
  const key = `lyc-checklist:${id}`;
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(key) ?? "{}"));
    } catch {}
  }, [key]);
  const toggle = (item: string) =>
    setDone((d) => {
      const next = { ...d, [item]: !d[item] };
      localStorage.setItem(key, JSON.stringify(next));
      return next;
    });
  const count = items.filter((i) => done[i]).length;

  return (
    <div>
      <p className="mb-3 font-semibold" aria-live="polite">
        {count} of {items.length} packed{count === items.length && items.length > 0 ? ". You're ready!" : ""}
      </p>
      <ul className="divide-y divide-teal/10 rounded-card bg-white/70 shadow-card print:shadow-none">
        {items.map((item) => (
          <li key={item}>
            <label className="flex min-h-14 cursor-pointer items-center gap-4 px-5">
              <input type="checkbox" className="peer sr-only" checked={!!done[item]} onChange={() => toggle(item)} />
              <span
                aria-hidden
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-lg border-2 border-teal peer-focus-visible:ring-4 peer-focus-visible:ring-mustard",
                  done[item] && "bg-teal text-cream",
                )}
              >
                {done[item] && <Check className="size-5" strokeWidth={3} />}
              </span>
              <span className={cn("text-lg", done[item] && "line-through opacity-70")}>{item}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-3 print:hidden">
        <Button variant="outline" onClick={() => window.print()}>
          <Printer aria-hidden /> Print
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setDone({});
            localStorage.removeItem(key);
          }}
        >
          <RotateCcw aria-hidden /> Start over
        </Button>
      </div>
    </div>
  );
}
