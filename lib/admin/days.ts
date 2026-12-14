import { formatLongDay } from "@/lib/format";
import { sastDayKey } from "@/lib/programme";

/** Every calendar day (SAST) from start to end, for day pickers and tabs. */
export function eventDayOptions(start: string, end: string) {
  const out: { key: string; label: string; iso: string }[] = [];
  for (let t = Date.parse(start); sastDayKey(new Date(t)) <= sastDayKey(end) && out.length < 14; t += 86_400_000) {
    const iso = new Date(t).toISOString();
    const key = sastDayKey(iso);
    if (!out.some((d) => d.key === key)) out.push({ key, label: formatLongDay(iso), iso });
  }
  return out;
}
