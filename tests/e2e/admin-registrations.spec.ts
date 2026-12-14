import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { db, linkFromLatestEmail, signInAs, uniq } from "./helpers";

test.use({ viewport: { width: 1280, height: 900 } });

/** A fresh published event (capacity 1) with one adult booked and one on the waitlist. */
async function setup() {
  const sb = db();
  const id = uniq();
  const start = new Date(Date.now() + 30 * 86_400_000);
  const { data: ev } = await sb
    .from("events")
    .insert({
      slug: `e2e-reg-${id}`, name: `E2E Reg ${id}`, type: "camp", starts_at: start.toISOString(),
      ends_at: new Date(start.getTime() + 2 * 86_400_000).toISOString(), price_cents: 80000, deposit_cents: 30000,
      capacity: 1, published: true, ref_prefix: "ERG",
    })
    .select("id, starts_at")
    .single();
  const dob = new Date(start.getTime() - 25 * 365.25 * 86_400_000).toISOString().slice(0, 10);
  const base = { event_id: ev!.id, last_name: "Tester", dob, gender: "male", phone: "0821234567", emergency_name: "E", emergency_relation: "Dad", emergency_phone: "0821112222" };
  const a = await sb.rpc("register_for_event", {
    p: { ...base, first_name: `Anna${id}`, email: `anna-${id}@example.test`, magic_token_hash: createHash("sha256").update(`a${id}`).digest("hex"), health: { allergies: "Bee stings", dietary: "Vegetarian" } },
  });
  const w = await sb.rpc("register_for_event", {
    p: { ...base, first_name: `Wait${id}`, email: `wait-${id}@example.test`, magic_token_hash: createHash("sha256").update(`w${id}`).digest("hex") },
  });
  expect(a.error).toBeNull();
  expect(w.error).toBeNull();
  return { id, eventId: ev!.id };
}

test("admin records payment, views logged health info, exports CSV, cancels and the waitlist gets the spot", async ({ page }) => {
  const { id, eventId } = await setup();
  await signInAs(page, "admin");

  await page.goto(`/admin/registrations?event=${eventId}`);
  await expect(page.getByRole("link", { name: `Anna${id} Tester` })).toBeVisible();
  await page.getByLabel("Search").fill(`wait${id}`);
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page.getByRole("link", { name: `Wait${id} Tester` })).toBeVisible();
  await expect(page.getByRole("link", { name: `Anna${id} Tester` })).toHaveCount(0);

  // CSV list
  const csv = await page.request.get(`/admin/registrations/export?event=${eventId}`);
  expect(csv.status()).toBe(200);
  const text = await csv.text();
  expect(text).toContain(`Anna${id}`);
  expect(text).not.toContain("Bee stings"); // no health info in the general list

  // Payment
  await page.goto(`/admin/registrations?event=${eventId}`);
  await page.getByRole("link", { name: `Anna${id} Tester` }).click();
  await page.getByLabel("Payment status").selectOption("paid");
  await page.getByRole("button", { name: "Save payment" }).click();
  await expect(page.getByText(/Saved\. Status: confirmed\. Payment email sent\./)).toBeVisible();
  const link = await linkFromLatestEmail(`anna-${id}@example.test`, "payment_confirmed", "/booking/");
  const booking = await page.request.get(link);
  expect(await booking.text()).toContain("Your ticket"); // the emailed link works
  const unknown = await page.request.get(`/booking/${"x".repeat(43)}`);
  expect(await unknown.text()).toContain("Email me a new link"); // unknown links get a way back in

  // Health: needs a reason, and is logged
  await page.getByLabel("Why do you need it?").fill(`E2E first aid ${id}`);
  await page.getByRole("button", { name: "Show health info" }).click();
  await expect(page.getByText("Bee stings")).toBeVisible();
  const { data: log } = await db().from("health_access_log").select("reason").eq("reason", `E2E first aid ${id}`);
  expect(log?.length).toBe(1);

  // Event health CSV (logged)
  await page.goto(`/admin/registrations/health?event=${eventId}`);
  await page.getByLabel("Why do you need it?").fill(`E2E kitchen ${id}`);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download CSV" }).click()]);
  const healthCsv = readFileSync((await download.path())!, "utf8");
  expect(healthCsv).toContain("Bee stings");
  expect((await db().from("health_access_log").select("id").eq("reason", `CSV download: E2E kitchen ${id}`)).data?.length).toBe(1);

  // Cancel frees the spot for the waitlist
  await page.goto(`/admin/registrations?event=${eventId}`);
  await page.getByRole("link", { name: `Anna${id} Tester` }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Cancel this registration" }).click();
  await expect(page.getByText(/Offered the spot to 1 person/)).toBeVisible();
  await linkFromLatestEmail(`wait-${id}@example.test`, "waitlist_offer", "/booking/");

  // Outbox viewer
  await page.goto("/admin/emails");
  await expect(page.getByText(`To wait-${id}@example.test`).first()).toBeVisible();
});

test("editors and check-in volunteers can't see registrations or exports", async ({ page }) => {
  const { eventId } = await setup();
  for (const role of ["editor", "checkin"] as const) {
    await signInAs(page, role);
    await page.goto(`/admin/registrations?event=${eventId}`);
    await expect(page).toHaveURL(/error=forbidden/);
    expect((await page.request.get(`/admin/registrations/export?event=${eventId}`)).status()).toBe(403);
    await page.goto("/admin/emails");
    await expect(page).toHaveURL(/error=forbidden/);
    await page.context().clearCookies();
  }
});

test("lost booking link: same answer either way, email only on a match", async ({ page }) => {
  const sb = db();
  const { data: r } = await sb.from("registrations").select("reference, email").not("email", "is", null).neq("status", "cancelled").is("anonymised_at", null).limit(1).single();
  await page.goto("/booking/lost");
  await page.getByLabel("Email you registered with").fill("nobody@example.test");
  await page.getByLabel("Booking reference").fill(r!.reference);
  await page.getByRole("button", { name: "Email me a new link" }).click();
  await expect(page.getByText(/If those details match a booking/)).toBeVisible();

  await page.goto("/booking/lost");
  await page.getByLabel("Email you registered with").fill(r!.email!);
  await page.getByLabel("Booking reference").fill(r!.reference.toLowerCase());
  await page.getByRole("button", { name: "Email me a new link" }).click();
  await expect(page.getByText(/If those details match a booking/)).toBeVisible();
  const link = await linkFromLatestEmail(r!.email!, "booking_link", "/booking/");
  await page.goto(link);
  await expect(page.getByText(r!.reference).first()).toBeVisible();
});
