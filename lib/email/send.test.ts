import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({}) }));
import { redactLinks } from "./send";

describe("redactLinks", () => {
  it("removes private tokens but keeps other links", () => {
    const t = "A".repeat(43);
    const html = `<a href="https://x.test/booking/${t}">b</a><a href="https://x.test/consent/${t}">c</a><a href="https://x.test/events/camp">e</a>`;
    const out = redactLinks(html);
    expect(out).not.toContain(t);
    expect(out).toContain("/booking/[private-link-removed]");
    expect(out).toContain("/events/camp");
  });
});
