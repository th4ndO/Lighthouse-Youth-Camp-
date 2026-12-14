import { describe, expect, it } from "vitest";
import { centsToRand, fromSastInput, randToCents, sastDate, toSastInput } from "./datetime";

describe("SAST datetime inputs", () => {
  it("round-trips", () => {
    expect(fromSastInput("2027-03-01T09:00")).toBe("2027-03-01T07:00:00.000Z");
    expect(toSastInput("2027-03-01T07:00:00.000Z")).toBe("2027-03-01T09:00");
    expect(toSastInput("2027-02-28T23:30:00Z")).toBe("2027-03-01T01:30");
    expect(sastDate("2027-02-28T23:30:00Z")).toBe("2027-03-01");
  });
  it("handles empty and junk", () => {
    expect(fromSastInput("")).toBeNull();
    expect(fromSastInput("tomorrow")).toBeUndefined();
    expect(toSastInput(null)).toBe("");
  });
});

describe("rand amounts", () => {
  it("parses", () => {
    expect(randToCents("R1 250")).toBe(125000);
    expect(randToCents("500.5")).toBe(50050);
    expect(randToCents("")).toBeNull();
    expect(randToCents("abc")).toBeUndefined();
    expect(randToCents("-5")).toBeUndefined();
    expect(centsToRand(125000)).toBe("1250");
    expect(centsToRand(50050)).toBe("500.50");
  });
});
