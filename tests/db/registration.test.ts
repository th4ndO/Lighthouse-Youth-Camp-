import { describe, expect, it } from "vitest";
import { anon, enabled, guardian, makeEvent, person, service } from "./helpers";

const register = (p: unknown) => service().rpc("register_for_event", { p });

describe.skipIf(!enabled)("register_for_event", () => {
  it("books adults as pending with a reference, then waitlists when full", async () => {
    const ev = await makeEvent({ capacity: 2 });
    const a = await register(person(ev, 20));
    const b = await register(person(ev, 21));
    const c = await register(person(ev, 22));
    expect(a.error).toBeNull();
    // References are unique across all events, so not always 0001 on a reused database.
    expect(a.data[0].reference).toMatch(/^TST\d{2}-\d{4}$/);
    expect(b.data[0].status).toBe("pending");
    expect(c.data[0].status).toBe("waitlist");
  });

  it("can't oversell when many people register at once", async () => {
    const ev = await makeEvent({ capacity: 5 });
    const results = await Promise.all(Array.from({ length: 12 }, (_, i) => register(person(ev, 20 + (i % 5)))));
    const statuses = results.map((r) => r.data?.[0]?.status);
    expect(statuses.filter((s) => s === "pending").length).toBe(5);
    expect(statuses.filter((s) => s === "waitlist").length).toBe(7);
  });

  it("rejects duplicates, closed events and minors without a guardian", async () => {
    const ev = await makeEvent();
    const p = person(ev, 20);
    await register(p);
    expect((await register({ ...p, magic_token_hash: "other" })).error?.message).toContain("ALREADY_REGISTERED");
    expect((await register(person(ev, 15))).error?.message).toContain("GUARDIAN_REQUIRED");
    const closed = await makeEvent({ reg_closes_at: new Date(Date.now() - 1000).toISOString() });
    expect((await register(person(closed, 20))).error?.message).toContain("REGISTRATION_CLOSED");
    const soon = await makeEvent({ reg_opens_at: new Date(Date.now() + 86_400_000).toISOString() });
    expect((await register(person(soon, 20))).error?.message).toContain("REGISTRATION_NOT_OPEN");
  });

  it("confirms only after payment AND guardian consent for minors", async () => {
    const sb = service();
    const ev = await makeEvent({ capacity: 10 });
    const g = guardian();
    const r = (await register({ ...person(ev, 16), guardian: g })).data[0];
    const reg = async () => (await sb.from("registrations").select("status, is_minor").eq("id", r.registration_id).single()).data!;
    expect((await reg()).is_minor).toBe(true);
    await sb.from("registrations").update({ payment_status: "paid" }).eq("id", r.registration_id);
    expect((await reg()).status).toBe("pending"); // consent still missing
    await sb.from("guardian_consents").update({ confirmed_at: new Date().toISOString() }).eq("registration_id", r.registration_id);
    expect((await reg()).status).toBe("confirmed");
  });

  it("free events confirm adults straight away and store health only when given", async () => {
    const sb = service();
    const ev = await makeEvent({ price_cents: 0 });
    const a = (await register({ ...person(ev, 19), health: { allergies: "Peanuts", dietary: "" } })).data[0];
    const b = (await register({ ...person(ev, 19), health: { allergies: " ", dietary: "" } })).data[0];
    expect(a.status).toBe("confirmed");
    const { count } = await sb.from("registration_health").select("*", { count: "exact", head: true }).in("registration_id", [a.registration_id, b.registration_id]);
    expect(count).toBe(1);
  });

  it("offers waitlist spots when someone cancels, and lapses unaccepted offers", async () => {
    const sb = service();
    const ev = await makeEvent({ capacity: 1 });
    const first = (await register(person(ev, 20))).data[0];
    const second = (await register(person(ev, 20))).data[0];
    expect(second.status).toBe("waitlist");
    await sb.from("registrations").update({ status: "cancelled" }).eq("id", first.registration_id);
    const offered = await sb.rpc("offer_waitlist_spots", { p_event_id: ev.id });
    expect(offered.data).toEqual([second.registration_id]);
    await sb.from("registrations").update({ waitlist_offer_expires_at: new Date(Date.now() - 1000).toISOString() }).eq("id", second.registration_id);
    const lapsed = await sb.rpc("lapse_waitlist_offers");
    expect(lapsed.data).toContain(second.registration_id);
  });

  it("is not callable by the public", async () => {
    const ev = await makeEvent();
    const { error } = await anon().rpc("register_for_event", { p: person(ev, 20) });
    expect(error).not.toBeNull();
    expect((await anon().rpc("run_retention")).error).not.toBeNull();
  });

  it("rate limits by key", async () => {
    const key = `test:${Date.now()}`;
    const hit = () => service().rpc("hit_rate_limit", { p_key: key, p_max: 2, p_window: "1 hour" });
    expect((await hit()).data).toBe(true);
    expect((await hit()).data).toBe(true);
    expect((await hit()).data).toBe(false);
  });
});
