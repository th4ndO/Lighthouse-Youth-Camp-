export const AUDIENCE_STATUSES = {
  confirmed: ["confirmed"],
  active: ["pending", "confirmed"],
  waitlist: ["waitlist"],
} as const;

export const AUDIENCE_LABEL = {
  confirmed: "Confirmed (paid) only",
  active: "Everyone registered (pending + confirmed)",
  waitlist: "Waitlist only",
} as const;
