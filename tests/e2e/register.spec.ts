import { expect, test, type Page } from "@playwright/test";
import { db, dobForAge, linkFromLatestEmail, uniq } from "./helpers";

// Start each run with an empty test event (capacity 3).
test.beforeAll(async () => {
  const { data: ev } = await db().from("events").select("id").eq("slug", "test-open-camp").single();
  await db().from("registrations").delete().eq("event_id", ev!.id);
  await db().from("rate_limits").delete().neq("key", ""); // the per-IP limit would block repeat runs

});

async function fillCamper(page: Page, p: { first: string; email: string; dob: string }) {
  await page.getByLabel("First name").fill(p.first);
  await page.getByLabel("Surname").fill("Tester");
  await page.getByLabel("Date of birth").fill(p.dob);
  await page.getByText("Female", { exact: true }).click();
  await page.getByLabel("Cellphone").fill("082 123 4567");
  await page.getByLabel("Email").fill(p.email);
  await page.getByText("M", { exact: true }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Name").fill("Emergency Person");
  await page.getByLabel("Relationship to you").fill("Mom");
  await page.getByLabel("Phone number").fill("0821112222");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Allergies").fill("Peanuts");
  await page.getByRole("button", { name: "Next" }).click();
}

async function finish(page: Page) {
  await expect(page.getByRole("heading", { name: "Payment" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("checkbox", { name: /I agree to the code of conduct/ }).check();
  await page.getByRole("checkbox", { name: /I've read the privacy policy/ }).check();
  await page.getByRole("button", { name: /Register|Join the waitlist/ }).click();
  await page.waitForURL(/\/booking\/.+\?new=1/);
}

test("adult registers, gets a ticket, uploads proof of payment, admin marks paid -> confirmed", async ({ page }) => {
  const email = `adult-${uniq()}@example.test`;
  await page.goto("/events/test-open-camp/register");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("⚠ Required").first()).toBeVisible(); // validation blocks empty step

  await fillCamper(page, { first: "Adult", email, dob: dobForAge(20) });
  await finish(page);

  await expect(page.getByText("You're registered!")).toBeVisible();
  await expect(page.getByRole("img", { name: /QR code for booking TOC\d\d-\d{4}/ })).toBeVisible();
  const ref = (await page.getByText(/^TOC\d\d-\d{4}$/).first().textContent())!.trim();

  // Proof of payment: a tiny real PNG; a fake "PNG" must be rejected.
  const png = Buffer.from("89504E470D0A1A0A0000000D4948445200000001000000010806000000", "hex");
  await page.locator("input[type=file]").setInputFiles({ name: "fake.png", mimeType: "image/png", buffer: Buffer.from("not an image") });
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(page.getByText("Please upload a PDF, JPG or PNG.")).toBeVisible();
  await page.locator("input[type=file]").setInputFiles({ name: "pop.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(page.getByText(/Thanks! We'll check it/)).toBeVisible();

  // Health stored separately; booking email logged with the link.
  const { data: reg } = await db().from("registrations").select("id, status, pop_file, registration_health(allergies)").eq("reference", ref).single();
  expect(reg!.pop_file).toBeTruthy();
  expect((reg as unknown as { registration_health: { allergies: string } }).registration_health.allergies).toBe("Peanuts");
  expect(reg!.status).toBe("pending");
  await linkFromLatestEmail(email, "registration_received", "/booking/");

  await db().from("registrations").update({ payment_status: "paid", amount_paid_cents: 50000 }).eq("id", reg!.id);
  await page.reload();
  await expect(page.getByText("Confirmed", { exact: true })).toBeVisible();
  await expect(page.getByText("✓ Paid in full")).toBeVisible();
});

test("under-18 needs a guardian; guardian confirms by email link", async ({ page }) => {
  const email = `minor-${uniq()}@example.test`;
  const gEmail = `guardian-${uniq()}@example.test`;
  await page.goto("/events/test-open-camp/register");
  await fillCamper(page, { first: "Minor", email, dob: dobForAge(15) });

  await expect(page.getByRole("heading", { name: "Parent or guardian" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Needed to attend").first()).toBeVisible();
  await page.getByLabel("Parent or guardian's name").fill("Guardian Person");
  await page.getByLabel("Their phone number").fill("0823334444");
  await page.getByLabel("Their email").fill(gEmail);
  await page.getByRole("checkbox", { name: /I may attend/ }).check();
  await page.getByRole("checkbox", { name: /Leaders may get emergency/ }).check();
  await page.getByRole("checkbox", { name: /I will keep the/ }).check();
  await page.getByText("No", { exact: true }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await finish(page);
  await expect(page.getByText(/waiting for Guardian Person to confirm/)).toBeVisible();

  const consentPath = await linkFromLatestEmail(gEmail, "guardian_consent_request", "/consent/");
  await page.goto(consentPath);
  await expect(page.getByText(/Minor Tester/)).toBeVisible();
  await page.getByRole("button", { name: "Confirm consent" }).click();
  await expect(page.getByText("Please choose yes or no").or(page.getByText(/are all needed/))).toBeVisible();
  await page.getByRole("checkbox", { name: /I give permission/ }).check();
  await page.getByRole("checkbox", { name: /If leaders can't reach me/ }).check();
  await page.getByRole("checkbox", { name: /will keep the/ }).check();
  await page.getByLabel("Yes").check();
  await page.getByRole("button", { name: "Confirm consent" }).click();
  await expect(page.getByText("Thank you! Consent is confirmed.")).toBeVisible();

  const { data } = await db().from("registrations").select("is_minor, guardian_consents(confirmed_at, consent_media)").eq("email", email).single();
  const g = (data as unknown as { guardian_consents: { confirmed_at: string; consent_media: boolean } }).guardian_consents;
  expect(data!.is_minor).toBe(true);
  expect(g.confirmed_at).toBeTruthy();
  expect(g.consent_media).toBe(true);
});

test("full event: waitlist, then a cancellation offers the spot", async ({ page }) => {
  // Capacity is 3; fill it directly, then register one more through the UI.
  const sb = db();
  const { data: ev } = await sb.from("events").select("id").eq("slug", "test-open-camp").single();
  const { count } = await sb.from("registrations").select("*", { count: "exact", head: true }).eq("event_id", ev!.id).in("status", ["pending", "confirmed"]);
  for (let i = count ?? 0; i < 3; i++) {
    await sb.rpc("register_for_event", { p: { event_id: ev!.id, first_name: `Fill${uniq()}`, last_name: "X", dob: dobForAge(20), phone: "0", email: `f${uniq()}@example.test`, emergency_name: "E", emergency_relation: "M", emergency_phone: "0", magic_token_hash: uniq() } });
  }
  const email = `wait-${uniq()}@example.test`;
  await page.goto("/events/test-open-camp/register");
  await expect(page.getByText("This event is full. You're joining the waitlist.")).toBeVisible();
  await fillCamper(page, { first: "Waiter", email, dob: dobForAge(21) });
  await finish(page);
  await expect(page.getByText("You're on the waitlist").first()).toBeVisible();
  await expect(page.getByRole("img", { name: /QR code/ })).toHaveCount(0);

  // Someone else cancels through their own booking page.
  const { data: victim } = await sb.from("registrations").select("id").eq("event_id", ev!.id).eq("status", "pending").order("created_at").limit(1).single();
  const token = "A".repeat(43);
  const { createHash } = await import("node:crypto");
  await sb.from("registrations").update({ magic_token_hash: createHash("sha256").update(token).digest("hex") }).eq("id", victim!.id);
  await page.goto(`/booking/${token}`);
  await page.getByText("Cancel my booking", { exact: true }).click();
  await page.getByText("Yes, cancel my booking").click();
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText(/Your booking is cancelled/).first()).toBeVisible();

  const offerPath = await linkFromLatestEmail(email, "waitlist_offer", "/booking/");
  await page.goto(offerPath);
  await expect(page.getByText("A spot opened up!")).toBeVisible();
  await page.getByRole("button", { name: "Take my spot" }).click();
  await expect(page.getByRole("heading", { name: "Your ticket" })).toBeVisible();
  await expect(page.getByText("A spot opened up!")).toHaveCount(0);
});
