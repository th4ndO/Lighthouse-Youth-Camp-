import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Brand logo files, used exactly as supplied (Brand Guide p.03-05).
 * Never recolour, stretch or rebuild. Minimum on-screen sizes:
 * emblem 150px, horizontal 300px, icon 32px. Below 150px use the icon.
 */
const FILES = {
  "emblem-full": { src: "/brand/emblem-full-colour.svg", w: 400, h: 400 },
  "emblem-white": { src: "/brand/emblem-white.svg", w: 400, h: 400 },
  "horizontal-full": { src: "/brand/horizontal-full-colour.svg", w: 1045, h: 400 },
  "horizontal-white": { src: "/brand/horizontal-white.svg", w: 1045, h: 400 },
  "icon-full": { src: "/brand/icon-full-colour.svg", w: 288, h: 288 },
  "icon-white": { src: "/brand/icon-white.svg", w: 288, h: 288 },
} as const;

const MIN_WIDTH: Record<keyof typeof FILES, number> = {
  "emblem-full": 150,
  "emblem-white": 150,
  "horizontal-full": 300,
  "horizontal-white": 300,
  "icon-full": 32,
  "icon-white": 32,
};

export type LogoVariant = keyof typeof FILES;

export function Logo({
  variant,
  width,
  className,
  priority,
  alt = "Lighthouse Youth Camp",
}: {
  variant: LogoVariant;
  width: number;
  className?: string;
  priority?: boolean;
  alt?: string;
}) {
  const f = FILES[variant];
  const w = Math.max(width, MIN_WIDTH[variant]);
  const h = Math.round((w * f.h) / f.w);
  return (
    <Image
      src={f.src}
      width={w}
      height={h}
      alt={alt}
      priority={priority}
      unoptimized /* SVG: already tiny and sharp */
      className={cn("select-none", className)}
    />
  );
}
