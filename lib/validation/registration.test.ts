import { describe, expect, it } from "vitest";
import { camperSchema, guardianSchema } from "./registration";

const camper = {
  first_name: " Thabo ", last_name: "M", dob: "2010-05-01", gender: "male", phone: "082 123 4567",
  email: "T@Example.com", church_choice: "lcc", tshirt_size: "M",
};

describe("registration validation", () => {
  it("trims, normalises phone and lowercases email", () => {
    const r = camperSchema.parse(camper);
    expect(r.first_name).toBe("Thabo");
    expect(r.phone).toBe("0821234567");
    expect(r.email).toBe("t@example.com");
  });
  it("rejects bad phones, future birthdays and missing sizes", () => {
    expect(camperSchema.safeParse({ ...camper, phone: "123" }).success).toBe(false);
    expect(camperSchema.safeParse({ ...camper, dob: "2999-01-01" }).success).toBe(false);
    expect(camperSchema.safeParse({ ...camper, tshirt_size: "" }).success).toBe(false);
  });
  it("needs the three required guardian consents but media is optional", () => {
    const g = { name: "G", phone: "0821234567", email: "g@x.co", consent_attend: true, consent_medical: true, consent_conduct: true, consent_media: false };
    expect(guardianSchema.safeParse(g).success).toBe(true);
    expect(guardianSchema.safeParse({ ...g, consent_medical: false }).success).toBe(false);
  });
});
