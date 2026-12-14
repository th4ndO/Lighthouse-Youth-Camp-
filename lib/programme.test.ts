import { describe, expect, it } from "vitest";
import { nowAndNext, repackDay, sastDayKey } from "./programme";

const s = (id: string, start: string, end: string) => ({ id, starts_at: `2027-01-23T${start}:00+02:00`, ends_at: `2027-01-23T${end}:00+02:00` });
const t = (hm: string) => Date.parse(`2027-01-23T${hm}:00+02:00`);
const day = [s("a", "08:00", "09:00"), s("b", "09:30", "10:30"), s("w1", "11:00", "12:00"), s("w2", "11:00", "12:00"), s("c", "13:00", "13:30")];

describe("nowAndNext", () => {
  it("finds the current session and the next one", () => {
    const r = nowAndNext(day, t("09:45"));
    expect(r.current.map((x) => x.id)).toEqual(["b"]);
    expect(r.next.map((x) => x.id)).toEqual(["w1", "w2"]);
  });
  it("handles gaps, the end of a session and the end of the day", () => {
    expect(nowAndNext(day, t("09:00")).current).toEqual([]); // ends are exclusive
    expect(nowAndNext(day, t("09:10")).next[0].id).toBe("b");
    expect(nowAndNext(day, t("14:00"))).toEqual({ current: [], next: [] });
  });
});

describe("repackDay", () => {
  it("swapping two sessions keeps the day's shape", () => {
    const [a, b] = [s("a", "08:00", "09:00"), s("b", "09:30", "10:00")];
    const out = repackDay([b, a]);
    expect(out).toEqual([
      { id: "b", starts_at: new Date(t("08:00")).toISOString(), ends_at: new Date(t("08:30")).toISOString() },
      { id: "a", starts_at: new Date(t("09:00")).toISOString(), ends_at: new Date(t("10:00")).toISOString() },
    ]);
  });
  it("keeps parallel workshops together", () => {
    const [w1, w2, c] = [s("w1", "11:00", "12:00"), s("w2", "11:00", "11:45"), s("c", "12:30", "13:00")];
    const out = repackDay([c, w1, w2]);
    const at = Object.fromEntries(out.map((o) => [o.id, o.starts_at]));
    expect(at.c).toBe(new Date(t("11:00")).toISOString());
    expect(at.w1).toBe(new Date(t("12:00")).toISOString());
    expect(at.w2).toBe(at.w1);
  });
  it("returns nothing when the order is unchanged", () => {
    expect(repackDay([s("a", "08:00", "09:00"), s("b", "09:30", "10:00")])).toEqual([]);
  });
});

describe("sastDayKey", () => {
  it("uses South African dates", () => {
    expect(sastDayKey("2027-01-22T23:30:00Z")).toBe("2027-01-23");
  });
});
