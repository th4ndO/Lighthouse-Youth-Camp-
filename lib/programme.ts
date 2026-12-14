import { TIMEZONE } from "./utils";

type Timed = { id: string; starts_at: string; ends_at: string };

/** SAST calendar date "2027-01-23" of a timestamp. */
export function sastDayKey(d: string | Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date(d));
}

/**
 * What's on now (can be several at once, e.g. parallel workshops) and the next
 * session(s) to start after that.
 */
export function nowAndNext<T extends Timed>(sessions: T[], now: number) {
  const sorted = [...sessions].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const current = sorted.filter((s) => Date.parse(s.starts_at) <= now && now < Date.parse(s.ends_at));
  const upcoming = sorted.filter((s) => Date.parse(s.starts_at) > now);
  const nextStart = upcoming[0]?.starts_at;
  const next = nextStart ? upcoming.filter((s) => s.starts_at === nextStart) : [];
  return { current, next };
}

/**
 * New times after reordering one day's sessions. The day keeps its first start
 * time and the gaps between slots; each session keeps its own length. Sessions
 * that started at the same time (parallel workshops) and stay next to each other
 * move together as one block. `ordered` is the day in its new order.
 * Returns only the sessions whose times changed.
 */
export function repackDay<T extends Timed>(ordered: T[]): { id: string; starts_at: string; ends_at: string }[] {
  type Block = { items: T[]; start: number; len: number };
  const toBlocks = (list: T[]) =>
    list.reduce<Block[]>((blocks, it) => {
      const start = Date.parse(it.starts_at);
      const len = Date.parse(it.ends_at) - start;
      const last = blocks[blocks.length - 1];
      if (last && last.start === start) {
        last.items.push(it);
        last.len = Math.max(last.len, len);
      } else blocks.push({ items: [it], start, len });
      return blocks;
    }, []);
  const original = toBlocks([...ordered].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)));
  if (original.length < 2) return [];
  const gaps = original.slice(1).map((b, i) => Math.max(0, b.start - (original[i].start + original[i].len)));
  let t = original[0].start;
  const out: { id: string; starts_at: string; ends_at: string }[] = [];
  toBlocks(ordered).forEach((block, i) => {
    for (const it of block.items) {
      const len = Date.parse(it.ends_at) - Date.parse(it.starts_at);
      if (t !== Date.parse(it.starts_at)) out.push({ id: it.id, starts_at: new Date(t).toISOString(), ends_at: new Date(t + len).toISOString() });
    }
    t += block.len + (gaps[i] ?? 0);
  });
  return out;
}

export const SESSION_TYPES = [
  { value: "worship", label: "Worship" },
  { value: "word", label: "Word / Sermon" },
  { value: "workshop", label: "Workshop" },
  { value: "games", label: "Games" },
  { value: "meal", label: "Meal" },
  { value: "free_time", label: "Free time" },
  { value: "prayer", label: "Prayer" },
  { value: "other", label: "Other" },
] as const;
export const SESSION_TYPE_LABEL = Object.fromEntries(SESSION_TYPES.map((t) => [t.value, t.label])) as Record<string, string>;
