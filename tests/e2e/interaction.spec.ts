import { expect, test } from "@playwright/test";
import { db, signInAs, uniq } from "./helpers";

// Phase 5: live Q&A and polls, prayer, testimonies, feedback, gallery, group email, My schedule.

const minute = 60_000;
const iso = (ms: number) => new Date(Math.floor(ms / minute) * minute).toISOString();

/** An event that's on now, with one session on now. Separate from liveEvent() so specs don't clash. */
async function interactionEvent() {
  const sb = db();
  const { data: old } = await sb.from("events").select("id").like("slug", "e2e-int-%");
  for (const e of old ?? []) {
    await sb.from("registrations").delete().eq("event_id", e.id);
    await sb.from("albums").delete().eq("event_id", e.id);
    await sb.from("events").delete().eq("id", e.id);
  }
  const id = uniq();
  const now = Date.now();
  const { data: ev } = await sb
    .from("events")
    .insert({ slug: `e2e-int-${id}`, name: `E2E Int ${id}`, type: "camp", starts_at: iso(now - 2 * 86_400_000), ends_at: iso(now + 86_400_000), price_cents: 0, published: true, ref_prefix: "EIN" })
    .select("id, slug")
    .single();
  const { data: s } = await sb
    .from("sessions")
    .insert([
      { event_id: ev!.id, title: `Talk ${id}`, type: "word", starts_at: iso(now - 30 * minute), ends_at: iso(now + 60 * minute), venue: "Main hall" },
      { event_id: ev!.id, title: `Games ${id}`, type: "games", starts_at: iso(now + 70 * minute), ends_at: iso(now + 120 * minute) },
    ])
    .select("id, title");
  const talk = s!.find((x) => x.title.startsWith("Talk"))!;
  return { id, eventId: ev!.id, slug: ev!.slug, sessionId: talk.id };
}

async function booking(eventId: string, first: string, minor = false) {
  const ref = `EIN27-${String(Math.floor(Math.random() * 9000) + 1000)}`;
  const { data, error } = await db()
    .from("registrations")
    .insert({ event_id: eventId, reference: ref, status: "confirmed", payment_status: "waived", first_name: first, last_name: "Tester", dob: minor ? "2012-01-01" : "2000-01-01", gender: "male", phone: "0820000000", email: `${first.toLowerCase()}@example.test`, emergency_name: "E", emergency_relation: "Mom", emergency_phone: "0820000001", is_minor: minor })
    .select("id")
    .single();
  if (error) throw error;
  if (minor) {
    await db().from("guardian_consents").insert({ registration_id: data.id, guardian_name: "Parent", guardian_phone: "0820000002", guardian_email: "parent@example.test", consent_attend: true, consent_medical: true, consent_media: false, consent_conduct: true, confirmed_at: new Date().toISOString() });
  }
  return data;
}

test.use({ viewport: { width: 1280, height: 900 } });

test("live Q&A and polls: ask, moderate, vote once, projector screen", async ({ page, browser }) => {
  const { id, eventId, sessionId } = await interactionEvent();

  const camper = await (await browser.newContext()).newPage();
  await camper.goto(`/live/${sessionId}`);
  await expect(camper.getByRole("heading", { name: `Talk ${id}` })).toBeVisible();
  await camper.getByLabel("Your question").fill(`How do I start reading the Bible? ${id}`);
  await camper.getByRole("button", { name: "Send question" }).click();
  await expect(camper.getByText("A leader will check it")).toBeVisible();
  await expect(camper.getByText(`How do I start reading the Bible? ${id}`)).toHaveCount(0); // not approved yet

  await signInAs(page, "editor");
  await page.goto(`/admin/live?event=${eventId}&session=${sessionId}`);
  const card = page.locator("li").filter({ hasText: `How do I start reading the Bible? ${id}` });
  await expect(card).toContainText("Waiting");
  await card.getByRole("button", { name: "Put on board" }).click();
  await expect(card.getByText("Done.")).toBeVisible();

  await page.getByLabel("Question", { exact: true }).fill(`Favourite camp meal? ${id}`);
  await page.getByLabel("Options").fill("Braai\nPap and wors\nPancakes");
  await page.getByLabel("Open it now").check();
  await page.getByRole("button", { name: "Add poll" }).click();
  await expect(page.getByText("Poll is open.")).toBeVisible();

  await camper.reload();
  await expect(camper.getByText(`How do I start reading the Bible? ${id}`)).toBeVisible();
  await expect(camper.getByText(`Favourite camp meal? ${id}`)).toBeVisible();
  await camper.getByRole("button", { name: "Pancakes" }).click();
  await expect(camper.getByText("Vote counted.")).toBeVisible();
  await expect(camper.getByText("1 vote", { exact: true })).toBeVisible();
  await camper.reload();
  await expect(camper.getByRole("button", { name: "Pancakes" })).toHaveCount(0); // one vote per phone
  await expect(camper.getByText("Pancakes ✓")).toBeVisible();

  const screen = await (await browser.newContext()).newPage();
  await screen.goto(`/screen/${sessionId}`);
  await expect(screen.getByText(`How do I start reading the Bible? ${id}`)).toBeVisible();
  await expect(screen.getByText(`Favourite camp meal? ${id}`)).toBeVisible();
  await expect(screen.getByText("Ask & vote")).toBeVisible();

  // Closing the poll reaches the screen without a reload (it polls every 5 s).
  await page.reload();
  await page.locator("li").filter({ hasText: `Favourite camp meal? ${id}` }).getByRole("button", { name: "Close" }).click();
  await expect(screen.getByText(`Favourite camp meal? ${id}`)).toHaveCount(0, { timeout: 12_000 });
});

test("prayer, testimonies and feedback are moderated and anonymous", async ({ page, browser }) => {
  const { id, eventId, slug } = await interactionEvent();
  const visitor = await (await browser.newContext()).newPage();

  // Prayer: private by default, shared only when the sender agrees and an admin approves.
  await visitor.goto("/prayer");
  await visitor.getByLabel("What can we pray for?").fill(`Pray for my exams ${id}`);
  await visitor.getByLabel("Your first name").fill("Thabo");
  await visitor.getByLabel("You may share this on the prayer wall").check();
  await visitor.getByRole("button", { name: "Send prayer request" }).click();
  await expect(visitor.getByText("Our prayer team will pray")).toBeVisible();
  await visitor.getByRole("button", { name: "Send another" }).click();
  await visitor.getByLabel("What can we pray for?").fill(`Private request ${id}`);
  await visitor.getByRole("button", { name: "Send prayer request" }).click();
  await expect(visitor.getByText("Our prayer team will pray")).toBeVisible();

  await signInAs(page, "admin");
  await page.goto("/admin/prayer");
  const shared = page.locator("li").filter({ hasText: `Pray for my exams ${id}` });
  const priv = page.locator("li").filter({ hasText: `Private request ${id}` });
  await expect(priv).toContainText("Private");
  await expect(priv.getByRole("button", { name: "Put on prayer wall" })).toHaveCount(0);
  await shared.getByRole("button", { name: "Put on prayer wall" }).click();
  await expect(shared).toHaveCount(0); // leaves the "To pray for" list
  await page.goto("/admin/prayer?show=all");
  await expect(shared).toContainText("On the prayer wall");
  await visitor.goto("/prayer");
  await expect(visitor.getByText(`Pray for my exams ${id}`)).toBeVisible();
  await expect(visitor.getByText(`Private request ${id}`)).toHaveCount(0);

  // Testimony: needs an editor's OK.
  await visitor.goto("/testimonies");
  await visitor.getByLabel("First name").fill("Lerato");
  await visitor.getByLabel("What did God do?").fill(`I met Jesus at camp and my life changed. ${id}`);
  await visitor.getByRole("button", { name: "Send my story" }).click();
  await expect(visitor.getByText("Tick the box so we may share it")).toBeVisible();
  await visitor.getByLabel("You may publish this on the website").check();
  await visitor.getByRole("button", { name: "Send my story" }).click();
  await expect(visitor.getByText("Thank you for sharing")).toBeVisible();
  await visitor.goto("/testimonies");
  await expect(visitor.getByText(`my life changed. ${id}`)).toHaveCount(0);
  await page.goto("/admin/testimonies");
  const story = page.locator("li").filter({ hasText: `my life changed. ${id}` });
  await story.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(story.getByText("Published ·")).toBeVisible();
  await visitor.goto("/testimonies");
  await expect(visitor.getByText(`my life changed. ${id}`)).toBeVisible();

  // Feedback: anonymous, admin sees the summary.
  await visitor.goto(`/events/${slug}/feedback`);
  await visitor.getByRole("button", { name: "Send feedback" }).click();
  await expect(visitor.getByText("Pick a rating").first()).toBeVisible();
  await visitor.getByLabel("5 - Loved it").check();
  await visitor.getByLabel("What was the highlight for you?").fill(`The worship ${id}`);
  await visitor.getByLabel("Yes", { exact: true }).check();
  await visitor.getByRole("button", { name: "Send feedback" }).click();
  await expect(visitor.getByText("Your feedback helps us plan")).toBeVisible();
  await page.goto(`/admin/feedback?event=${eventId}`);
  await expect(page.getByText("5.0 / 5")).toBeVisible();
  await expect(page.getByText(`The worship ${id}`)).toBeVisible();
});

// 1x1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

test("gallery: don't-photograph list, upload needs the check, publish", async ({ page, browser }) => {
  const { id, eventId } = await interactionEvent();
  await booking(eventId, `Minor${id}`, true);
  await signInAs(page, "editor");
  await page.goto("/admin/gallery");
  await page.getByLabel("Title").fill(`Camp photos ${id}`);
  await page.getByLabel("Web address").fill(`camp-photos-${id}`);
  await page.getByLabel("Event").selectOption(eventId);
  await page.getByRole("button", { name: "Create album" }).click();
  await page.waitForURL(/\/admin\/gallery\/[0-9a-f-]{36}$/);
  await expect(page.getByText(`Minor${id} Tester`)).toBeVisible();
  await expect(page.getByText("Parent said no to photos")).toBeVisible();

  await page.getByLabel("Choose photos").setInputFiles([{ name: "a.png", mimeType: "image/png", buffer: PNG }]);
  const upload = page.getByRole("button", { name: /Upload 1 photo/ });
  await expect(upload).toBeDisabled();
  await page.getByLabel(/checked these photos/).check();
  await upload.click();
  await expect(page.getByText("Done: 1 uploaded.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Photos (1)" })).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  const res = await visitor.goto(`/gallery/camp-photos-${id}`);
  expect(res?.status()).toBe(404); // not published yet
  await page.getByLabel("Published (visible on the website)").check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await visitor.goto(`/gallery/camp-photos-${id}`);
  await expect(visitor.getByRole("heading", { name: `Camp photos ${id}` })).toBeVisible();
  await expect(visitor.getByRole("img", { name: "Photo 1 of 1" })).toBeVisible();
});

test("group email goes once per address and is logged; My schedule stars persist", async ({ page }) => {
  const { id, eventId, slug } = await interactionEvent();
  await booking(eventId, `Ann${id}`);
  await booking(eventId, `Ben${id}`);
  await signInAs(page, "admin");
  await page.goto(`/admin/registrations/email?event=${eventId}`);
  await page.getByLabel("Subject").fill(`Bus leaves at 7 ${id}`);
  await page.getByLabel("Message", { exact: true }).fill("Please be at the church by 06:45.\n\nBring your water bottle.");
  await page.getByRole("button", { name: "Send email" }).click();
  await expect(page.getByText("Tick the box to confirm")).toBeVisible();
  await page.getByLabel("I've checked the message and who it goes to").check();
  await page.getByRole("button", { name: "Send email" }).click();
  await expect(page.getByText(/Done: 2 emails logged/)).toBeVisible();
  const { data } = await db().from("email_outbox").select("to_email").eq("template", "broadcast").eq("event_id", eventId);
  expect(data?.length).toBe(2);
  await page.reload();
  await expect(page.getByText(`Bus leaves at 7 ${id}`)).toBeVisible();

  // My schedule (phone only, localStorage).
  await page.goto(`/events/${slug}/programme`);
  await page.getByRole("button", { name: `Add to my schedule: Talk ${id}` }).click();
  await page.getByRole("button", { name: /My schedule/ }).click();
  await expect(page.getByRole("heading", { name: `Talk ${id}` })).toBeVisible();
  await expect(page.getByRole("heading", { name: `Games ${id}` })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ask a question & vote" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: `Remove from my schedule: Talk ${id}` })).toHaveAttribute("aria-pressed", "true");
});
