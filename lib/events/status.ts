import type { CampEvent } from "@/lib/data/types";

export type RegState =
  | "coming_soon"
  | "open"
  | "closing_soon"
  | "full"
  | "closed"
  | "live"
  | "past"
  | "cancelled";

export const REG_STATE_LABELS: Record<RegState, string> = {
  coming_soon: "Coming soon",
  open: "Registration open",
  closing_soon: "Closing soon",
  full: "Full: join the waitlist",
  closed: "Registration closed",
  live: "Happening now",
  past: "Past event",
  cancelled: "Cancelled",
};

export const CLOSING_SOON_DAYS = 7;

type StatusInput = Pick<
  CampEvent,
  "starts_at" | "ends_at" | "reg_opens_at" | "reg_closes_at" | "capacity" | "status_override"
>;

/**
 * Registration state (brief §3.2): Coming soon → Open → Closing soon →
 * Full (waitlist) → Closed → Live → Past. Pure, so it is unit-tested.
 * With no close date, registration closes when the event starts.
 */
export function getRegState(event: StatusInput, spotsTaken: number, now: Date = new Date()): RegState {
  const t = now.getTime();
  const start = Date.parse(event.starts_at);
  const end = Date.parse(event.ends_at);
  if (event.status_override === "cancelled") return "cancelled";
  if (t >= end) return "past";
  if (t >= start) return "live";
  if (event.status_override === "closed") return "closed";

  const opens = event.reg_opens_at ? Date.parse(event.reg_opens_at) : null;
  const closes = event.reg_closes_at ? Date.parse(event.reg_closes_at) : start;
  if (opens !== null && t < opens) return "coming_soon";
  if (t >= closes) return "closed";
  if (event.capacity !== null && spotsTaken >= event.capacity) return "full";
  if (closes - t <= CLOSING_SOON_DAYS * 86_400_000) return "closing_soon";
  return "open";
}

/** Spots left, or null when there is no capacity limit. Never negative. */
export function spotsLeft(capacity: number | null, taken: number): number | null {
  if (capacity === null) return null;
  return Math.max(0, capacity - taken);
}

/** Can someone start a registration (or join the waitlist) right now? */
export function canRegister(state: RegState) {
  return state === "open" || state === "closing_soon" || state === "full";
}

/** Age on a given date (the event's start date decides guardian consent). */
export function ageOn(dob: string | Date, on: string | Date): number {
  const b = new Date(dob);
  const d = new Date(on);
  let age = d.getUTCFullYear() - b.getUTCFullYear();
  const m = d.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && d.getUTCDate() < b.getUTCDate())) age--;
  return age;
}

export function needsGuardianConsent(dob: string | Date, eventStart: string | Date) {
  return ageOn(dob, eventStart) < 18;
}
