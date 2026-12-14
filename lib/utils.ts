import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const TIMEZONE = "Africa/Johannesburg";

/** "Fri 10 Jan" in SAST, per the brief's date format (built from parts: en-ZA pads days as "02"). */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatShortDate(d: Date | string) {
  // en-ZA pads days ("02") and writes "Sept", so build it from numeric parts.
  const parts = new Intl.DateTimeFormat("en-ZA", {
    timeZone: TIMEZONE,
    weekday: "short",
    day: "numeric",
    month: "numeric",
  }).formatToParts(new Date(d));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("weekday")} ${Number(get("day"))} ${MONTHS[Number(get("month")) - 1]}`;
}

/** "15:00" in SAST. */
export function formatTime(d: Date | string) {
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(d));
}
