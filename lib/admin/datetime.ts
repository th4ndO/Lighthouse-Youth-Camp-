// South Africa has no daylight saving, so SAST is always UTC+02:00.
// Admin forms use <input type="datetime-local"> whose value has no zone; we treat it as SAST.

const OFFSET_MS = 2 * 60 * 60 * 1000;

/** ISO timestamp -> "2027-03-01T09:00" (SAST) for a datetime-local input. */
export function toSastInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(Date.parse(iso) + OFFSET_MS);
  return d.toISOString().slice(0, 16);
}

/** "2027-03-01T09:00" (SAST) -> ISO timestamp. Empty -> null. Invalid -> undefined. */
export function fromSastInput(v: string | null | undefined): string | null | undefined {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return undefined;
  const t = Date.parse(`${v}:00+02:00`);
  return Number.isNaN(t) ? undefined : new Date(t).toISOString();
}

/** ISO timestamp -> "2027-03-01" (the SAST calendar date). */
export function sastDate(iso: string): string {
  return toSastInput(iso).slice(0, 10);
}

/** Rand text ("1 250", "R500", "500.50") -> cents. Empty -> null. Invalid -> undefined. */
export function randToCents(v: string | null | undefined): number | null | undefined {
  const s = (v ?? "").replace(/[R\s ,]/gi, "");
  if (!s) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return undefined;
  return Math.round(Number(s) * 100);
}

export function centsToRand(c: number | null | undefined): string {
  if (c == null) return "";
  return c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2);
}
