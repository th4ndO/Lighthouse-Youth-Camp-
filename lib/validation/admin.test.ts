import { describe, expect, it } from "vitest";
import { eventSchema, faqsToText, parseFaqs, postSchema, sessionSchema, slugify } from "./admin";

const base = {
  name: "Summer Camp",
  slug: "summer-camp-2027",
  type: "camp",
  starts_at: "2027-12-10T17:00",
  ends_at: "2027-12-13T12:00",
  price_cents: "1 250",
  deposit_cents: "500",
  ref_prefix: "lyc",
  what_to_bring: "Bible\n\n Torch \n",
  faqs: "Q: Can I bring a phone?\nA: Yes.\n\nQ: Food?\nA: All meals included.",
  published: "on",
};

describe("eventSchema", () => {
  it("parses a valid event", () => {
    const r = eventSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.starts_at).toBe("2027-12-10T15:00:00.000Z");
    expect(r.data.price_cents).toBe(125000);
    expect(r.data.deposit_cents).toBe(50000);
    expect(r.data.ref_prefix).toBe("LYC");
    expect(r.data.what_to_bring).toEqual(["Bible", "Torch"]);
    expect(r.data.faqs).toHaveLength(2);
    expect(r.data.published).toBe(true);
    expect(r.data.allow_pay_at_gate).toBe(false);
    expect(r.data.capacity).toBeNull();
  });
  it("rejects bad combinations", () => {
    const r = eventSchema.safeParse({ ...base, ends_at: "2027-12-09T10:00", deposit_cents: "5000", slug: "Bad Slug" });
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path.join("."));
    expect(paths).toContain("slug");
  });
  it("catches ends-before-start and deposit over price", () => {
    const r = eventSchema.safeParse({ ...base, ends_at: "2027-12-09T10:00", deposit_cents: "5000" });
    const paths = r.error!.issues.map((i) => i.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["ends_at", "deposit_cents"]));
  });
  it("rejects half-written FAQs", () => {
    expect(eventSchema.safeParse({ ...base, faqs: "Q: Only a question" }).success).toBe(false);
  });
});

describe("helpers", () => {
  it("faq text round-trips", () => {
    const f = [{ q: "One?", a: "Two." }, { q: "Three?", a: "Four\nlines." }];
    expect(parseFaqs(faqsToText(f))).toEqual(f);
  });
  it("slugifies", () => {
    expect(slugify("Summer Camp 2027!")).toBe("summer-camp-2027");
    expect(slugify("Café — Night")).toBe("cafe-night");
  });
  it("post drafts have null published_at", () => {
    const r = postSchema.safeParse({ title: "Hi", slug: "hi", category: "recap", body_md: "Hello" });
    expect(r.success && r.data.published_at).toBeNull();
  });
});

describe("sessionSchema", () => {
  const ok = { date: "2027-01-23", start: "09:00", end: "10:30", title: "Morning", type: "word" };
  it("builds SAST timestamps", () => {
    const r = sessionSchema.safeParse(ok);
    expect(r.success && r.data.starts_at).toBe("2027-01-23T07:00:00.000Z");
    expect(r.success && r.data.speaker_id).toBeNull();
  });
  it("rejects an end before the start", () => {
    const r = sessionSchema.safeParse({ ...ok, end: "08:00" });
    expect(r.error?.issues[0].path).toEqual(["end"]);
  });
});
