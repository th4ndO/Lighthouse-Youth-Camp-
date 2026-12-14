import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const TIMEZONE = "Africa/Johannesburg";

/** "Fri 10 Jan" in SAST, per the brief's date format. */
export function formatShortDate(d: Date | string) {
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: TIMEZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
  })
    .format(new Date(d))
    .replace(",", "");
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
