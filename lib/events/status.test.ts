import { describe, expect, it } from "vitest";
import { ageOn, canRegister, getRegState, needsGuardianConsent, spotsLeft } from "./status";

const ev = {
  starts_at: "2027-07-02T14:00:00Z",
  ends_at: "2027-07-04T12:00:00Z",
  reg_opens_at: "2027-03-01T06:00:00Z",
  reg_closes_at: "2027-06-20T21:59:00Z",
  capacity: 100,
  status_override: null,
} as const;
const at = (iso: string) => new Date(iso);

describe("getRegState", () => {
  it("is coming soon before registration opens", () => {
    expect(getRegState(ev, 0, at("2027-02-01T00:00:00Z"))).toBe("coming_soon");
  });
  it("is open between open and close", () => {
    expect(getRegState(ev, 10, at("2027-04-01T00:00:00Z"))).toBe("open");
  });
  it("is closing soon in the last 7 days", () => {
    expect(getRegState(ev, 10, at("2027-06-15T00:00:00Z"))).toBe("closing_soon");
  });
  it("is full when capacity is reached, even when closing soon", () => {
    expect(getRegState(ev, 100, at("2027-04-01T00:00:00Z"))).toBe("full");
    expect(getRegState(ev, 120, at("2027-06-15T00:00:00Z"))).toBe("full");
  });
  it("is closed after the close date", () => {
    expect(getRegState(ev, 10, at("2027-06-25T00:00:00Z"))).toBe("closed");
  });
  it("is live during the event and past afterwards", () => {
    expect(getRegState(ev, 10, at("2027-07-03T00:00:00Z"))).toBe("live");
    expect(getRegState(ev, 10, at("2027-07-04T12:00:00Z"))).toBe("past");
  });
  it("respects manual overrides", () => {
    expect(getRegState({ ...ev, status_override: "closed" }, 0, at("2027-04-01T00:00:00Z"))).toBe("closed");
    expect(getRegState({ ...ev, status_override: "cancelled" }, 0, at("2027-07-03T00:00:00Z"))).toBe("cancelled");
  });
  it("with no dates or capacity: open until the event starts", () => {
    const e = { ...ev, reg_opens_at: null, reg_closes_at: null, capacity: null };
    expect(getRegState(e, 9999, at("2027-01-01T00:00:00Z"))).toBe("open");
    expect(getRegState(e, 0, at("2027-06-30T00:00:00Z"))).toBe("closing_soon");
  });
});

describe("spots and registering", () => {
  it("never goes below zero and is null without a limit", () => {
    expect(spotsLeft(100, 37)).toBe(63);
    expect(spotsLeft(100, 120)).toBe(0);
    expect(spotsLeft(null, 5)).toBeNull();
  });
  it("allows registering only when open, closing soon or full (waitlist)", () => {
    expect(canRegister("open")).toBe(true);
    expect(canRegister("full")).toBe(true);
    expect(canRegister("closed")).toBe(false);
    expect(canRegister("coming_soon")).toBe(false);
  });
});

describe("age and guardian consent", () => {
  it("counts age on the event start date", () => {
    expect(ageOn("2009-07-02", "2027-07-02")).toBe(18);
    expect(ageOn("2009-07-03", "2027-07-02")).toBe(17);
  });
  it("needs consent only for under-18s on the start date", () => {
    expect(needsGuardianConsent("2009-07-03", "2027-07-02")).toBe(true);
    expect(needsGuardianConsent("2009-07-02", "2027-07-02")).toBe(false);
  });
});

import { formatDateRange, formatRand } from "@/lib/format";
import { formatShortDate } from "@/lib/utils";
describe("formatting", () => {
  it("formats rand amounts with spaces and Free for zero", () => {
    expect(formatRand(125000)).toBe("R1\u00a0250");
    expect(formatRand(0)).toBe("Free");
  });
  it("writes dates as Fri 10 Jan, in SAST even late at night UTC", () => {
    expect(formatShortDate("2027-01-10T08:00:00Z")).toBe("Sun 10 Jan");
    expect(formatShortDate("2027-01-09T23:30:00Z")).toBe("Sun 10 Jan");
  });
  it("formats date ranges in SAST", () => {
    expect(formatDateRange("2027-07-02T14:00:00Z", "2027-07-04T12:00:00Z")).toBe("Fri 2 – Sun 4 Jul");
    expect(formatDateRange("2027-09-11T07:00:00Z", "2027-09-11T15:00:00Z")).toBe("Sat 11 Sep, 09:00 – 17:00");
  });
});

import { buildIcs } from "./ics";
describe("calendar file", () => {
  it("builds a valid VEVENT in UTC with escaped text", () => {
    const ics = buildIcs({ uid: "x@lyc", title: "Camp, 2027; fun", start: "2027-07-02T14:00:00Z", end: "2027-07-04T12:00:00Z" });
    expect(ics).toContain("DTSTART:20270702T140000Z");
    expect(ics).toContain("SUMMARY:Camp\\, 2027\; fun");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
});
