import { expect, test } from "@playwright/test";
import { db, liveBooking, liveEvent, signInAs, uniq } from "./helpers";

const minute = 60_000;

test.use({ viewport: { width: 1280, height: 900 } });

test("live programme: Now/Next, updates without reload, reorder, and Happening now on home", async ({ page, browser }) => {
  // The Now (-1 h) and Next (+2.5 h) sessions must fall on the same SAST day, or reordering them is (rightly) disabled.
  const sastNow = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Johannesburg", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
  test.skip(sastNow < "01:00" || sastNow >= "21:30", "too close to midnight (SAST) for same-day Now/Next sessions");
  const { id, eventId, slug } = await liveEvent();

  const camper = await (await browser.newContext()).newPage();
  await camper.goto(`/events/${slug}/programme`);
  const banner = camper.locator(".sticky").first();
  await expect(banner).toContainText(`Now Session ${id}`);
  await expect(banner).toContainText(`Next up`);
  await expect(banner).toContainText(`Next Session ${id}`);
  await expect(camper.getByRole("article").filter({ hasText: `Now Session ${id}` }).getByText("NOW", { exact: true })).toBeVisible();

  // An editor adds a session.
  await signInAs(page, "editor");
  await page.goto(`/admin/programme?event=${eventId}`);
  await page.getByRole("link", { name: "Add session" }).first().click();
  const later = new Date(Date.now() + 4 * 3600_000);
  const hhmm = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Johannesburg", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  const dateKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(later);
  test.skip(hhmm(later) >= "23:00", "too close to midnight for a same-day session");
  await page.getByLabel("Day", { exact: true }).selectOption(dateKey);
  await page.getByLabel("Starts").fill(hhmm(later));
  await page.getByLabel("Ends").fill(hhmm(new Date(later.getTime() + 30 * minute)));
  await page.getByLabel("Title").fill(`Added ${id}`);
  await page.getByLabel("Type").selectOption("meal");
  await expect(page.getByLabel(/Show an "Updated" badge/)).toBeChecked(); // event is live
  await page.getByRole("button", { name: "Add session" }).click();
  await page.waitForURL(/saved=1/);

  // The camper's open page picks it up without a reload (same path Realtime uses).
  await camper.evaluate(() => window.dispatchEvent(new Event("online")));
  const todayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date());
  if (dateKey !== todayKey) {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Johannesburg", weekday: "short", day: "numeric", month: "short" }).formatToParts(later);
    const get = (t: string) => parts.find((p) => p.type === t)!.value;
    await camper.getByRole("tab", { name: new RegExp(`^${get("weekday")} ${get("day")} ${get("month").slice(0, 3)}`) }).click();
  }
  const added = camper.getByRole("article").filter({ hasText: `Added ${id}` });
  await expect(added).toBeVisible();
  await expect(added.getByText("Updated")).toBeVisible();

  // Move "Next Session" earlier than "Now Session": times swap, the day keeps its shape.
  const before = (await db().from("sessions").select("title, starts_at").eq("event_id", eventId).order("starts_at")).data!;
  await page.getByRole("button", { name: `Move Next Session ${id} earlier` }).click();
  await expect(page.getByText("Order saved.")).toBeVisible();
  const after = (await db().from("sessions").select("title, starts_at, is_updated").eq("event_id", eventId).order("starts_at")).data!;
  expect(after[0].title).toBe(`Next Session ${id}`);
  expect(after[0].starts_at).toBe(before[0].starts_at);
  expect(after[0].is_updated).toBe(true);

  // Home switches to "Happening now". (Pages are cached for up to 60 s and this
  // test made the event straight in the database, so load once to refresh.)
  await camper.goto("/");
  await camper.waitForTimeout(1500);
  await camper.reload();
  await expect(camper.getByText("Happening now").first()).toBeVisible();
  await expect(camper.getByRole("heading", { level: 1, name: `E2E Live ${id}` })).toBeVisible();
  await expect(camper.getByRole("link", { name: "Today's full programme" })).toHaveAttribute("href", `/events/${slug}/programme`);
});

test("check-in: search by name, mark arrived and undo; volunteer sees no contact details", async ({ page }) => {
  const { id, eventId } = await liveEvent();
  const reg = await liveBooking(eventId, `Gate${id}`);

  await signInAs(page, "checkin");
  await page.goto(`/admin/check-in?event=${eventId}`);
  await page.getByLabel("Name or reference").fill(`gate${id}`);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText(`Gate${id} Tester`)).toBeVisible();
  await expect(page.getByText(`gate${id}@example.test`)).toHaveCount(0);
  await expect(page.getByText("0820000000")).toHaveCount(0);
  await page.getByRole("button", { name: "Mark arrived" }).click();
  await expect(page.getByText(/Arrived \d\d:\d\d/)).toBeVisible();
  expect((await db().from("registrations").select("checked_in_at").eq("id", reg.id).single()).data!.checked_in_at).not.toBeNull();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "Mark arrived" })).toBeVisible();
});

test("daily cron: needs the secret; sends the 7-day reminder once", async ({ request }) => {
  expect((await request.get("/api/cron/daily")).status()).toBe(401);
  expect((await request.get("/api/cron/daily", { headers: { Authorization: "Bearer wrong" } })).status()).toBe(401);

  const sb = db();
  const id = uniq();
  // Starts at 10:00 SAST, 7 days from today.
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date(Date.now() + 7 * 86_400_000));
  const { data: ev } = await sb
    .from("events")
    .insert({ slug: `e2e-cron-${id}`, name: `E2E Cron ${id}`, type: "camp", starts_at: `${day}T10:00:00+02:00`, ends_at: `${day}T18:00:00+02:00`, price_cents: 0, published: true, ref_prefix: "ECR", what_to_bring: ["Torch"] })
    .select("id")
    .single();
  await sb.rpc("register_for_event", {
    p: { event_id: ev!.id, first_name: "Cron", last_name: "Tester", dob: "2000-01-01", gender: "male", phone: "0", email: `cron-${id}@example.test`, emergency_name: "E", emergency_relation: "Dad", emergency_phone: "0", magic_token_hash: `cron-${id}` },
  });
  const auth = { Authorization: `Bearer ${process.env.CRON_SECRET}` };
  const r1 = await request.get("/api/cron/daily", { headers: auth });
  expect(r1.status()).toBe(200);
  expect((await r1.json()).emails.reminder_7).toBeGreaterThanOrEqual(1);
  await request.get("/api/cron/daily", { headers: auth });
  const { data: mails } = await sb.from("email_outbox").select("html").eq("to_email", `cron-${id}@example.test`).eq("template", "reminder_7");
  expect(mails).toHaveLength(1);
  expect(mails![0].html).toContain("Torch");
});

test("offline: the programme opens with no signal after one visit", async ({ page, context }) => {
  const { id, slug } = await liveEvent();
  await page.goto(`/events/${slug}/programme`);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by the service worker, which saves the page
  await expect(page.getByText(`Now Session ${id}`).first()).toBeVisible();
  await page.waitForTimeout(500);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(`Now Session ${id}`).first()).toBeVisible();
  await expect(page.getByText(/You're offline/)).toBeVisible();

  await page.goto("/speakers"); // never visited: the offline page lists what's saved
  await expect(page.getByRole("heading", { name: "No signal" })).toBeVisible();
  await expect(page.getByRole("link", { name: /programme/i }).first()).toBeVisible();

  await page.goto("/programme"); // the bottom tab goes to the saved programme
  await expect(page).toHaveURL(new RegExp(`/events/${slug}/programme$`));
  await expect(page.getByText(`Now Session ${id}`).first()).toBeVisible();
  await context.setOffline(false);
});
