import { cn } from "@/lib/utils";

/**
 * "CAMP 2027" pill (Brand Guide p.08). Always beside or under the logo, never inside it.
 * Colour swaps each year: odd years Deep Coral with cream text, even years Deep Teal with mustard text.
 * Pass label="[YEAR]" style placeholders until real dates exist.
 */
export function YearTag({
  year,
  prefix = "Camp",
  className,
  size = "md",
}: {
  year: number | string;
  prefix?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const n = typeof year === "number" ? year : parseInt(year, 10);
  const teal = Number.isFinite(n) && n % 2 === 0;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-heading uppercase leading-none",
        // Anton at these sizes counts as large text, so cream/coral-deep (3.87:1) passes AA.
        size === "sm" && "px-3 py-1.5 text-[19px] tracking-[0.18em]",
        size === "md" && "px-5 py-2.5 text-2xl tracking-[0.2em]",
        size === "lg" && "px-7 py-3 text-3xl tracking-[0.22em]",
        teal ? "bg-teal text-mustard" : "bg-coral-deep text-cream",
        className,
      )}
    >
      {prefix} {year}
    </span>
  );
}
