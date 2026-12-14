import { REG_STATE_LABELS, type RegState } from "@/lib/events/status";
import { cn } from "@/lib/utils";

// All combinations are AA for small text: teal on sage-light/mustard/cream-dark, cream on teal.
const STYLES: Record<RegState, string> = {
  coming_soon: "bg-cream-dark text-teal",
  open: "bg-sage-light text-teal",
  closing_soon: "bg-mustard text-teal",
  full: "bg-mustard text-teal",
  closed: "bg-cream-dark text-teal",
  live: "bg-teal text-cream",
  past: "bg-cream-dark text-teal",
  cancelled: "bg-cream-dark text-teal line-through",
};

export function StatusBadge({ state, className }: { state: RegState; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold", STYLES[state], className)}>
      {state === "live" && <span aria-hidden className="mr-1.5 size-2 animate-pulse rounded-full bg-mustard" />}
      {REG_STATE_LABELS[state]}
    </span>
  );
}
