import { TIMEZONE, formatShortDate, formatTime } from "./utils";

const WEEKDAYS: Record<string, string> = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };

/** "Friday 2 Jul" */
export function formatLongDay(d: string) {
  const [wd, ...rest] = formatShortDate(d).split(" ");
  return `${WEEKDAYS[wd] ?? wd} ${rest.join(" ")}`;
}

/** "R1 250" style rand amounts (non-breaking space so prices never wrap). 0 shows as "Free". */
export function formatRand(cents: number) {
  if (cents === 0) return "Free";
  const r = cents / 100;
  return "R" + new Intl.NumberFormat("en-ZA", { maximumFractionDigits: r % 1 ? 2 : 0 }).format(r).replace(/[\s,]/g, "\u00a0");
}

function dayKey(d: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date(d));
}

/** "Fri 2 – Sun 4 Jul" or "Sat 12 Sep, 09:00 – 17:00" for one-day events. */
export function formatDateRange(start: string, end: string) {
  if (dayKey(start) === dayKey(end)) return `${formatShortDate(start)}, ${formatTime(start)} – ${formatTime(end)}`;
  const s = formatShortDate(start);
  const e = formatShortDate(end);
  const sMonth = s.split(" ").pop();
  const eMonth = e.split(" ").pop();
  return sMonth === eMonth ? `${s.replace(` ${sMonth}`, "")} – ${e}` : `${s} – ${e}`;
}

export function formatYear(d: string) {
  return new Intl.DateTimeFormat("en-ZA", { timeZone: TIMEZONE, year: "numeric" }).format(new Date(d));
}

/** Group sessions by SAST calendar day. */
export function groupByDay<T extends { starts_at: string }>(items: T[]) {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const k = dayKey(it.starts_at);
    map.set(k, [...(map.get(k) ?? []), it]);
  }
  return [...map.entries()].map(([key, list]) => ({
    key,
    label: formatLongDay(list[0].starts_at),
    items: list,
  }));
}

export function ageRange(min: number | null, max: number | null) {
  if (min && max) return `Ages ${min}–${max}`;
  if (min) return `Ages ${min}+`;
  if (max) return `Up to age ${max}`;
  return null;
}
