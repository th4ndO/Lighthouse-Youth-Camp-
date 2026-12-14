import { expect, test } from "@playwright/test";
import { db, signInAs, uniq } from "./helpers";

test.use({ viewport: { width: 1280, height: 900 } });

test("admin creates, edits, publishes and duplicates an event", async ({ page }) => {
  const slug = `e2e-camp-${uniq()}`;
  await signInAs(page, "admin");
  await page.goto("/admin/events/new");
  await page.getByLabel("Event name").fill("E2E Camp");
  await page.getByLabel("Web address").fill(slug);
  await page.getByLabel("Starts").fill("2030-12-10T17:00");
  await page.getByLabel("Ends").fill("2030-12-09T12:00"); // before start: should be rejected
  await page.getByLabel("Full price (R)").fill("850");
  await page.getByLabel("What to bring").fill("Bible\nTorch");
  await page.getByRole("button", { name: "Create event" }).click();
  await expect(page.getByText("⚠ Ends before it starts")).toBeVisible();
  // What they typed is still there.
  await expect(page.getByLabel("Event name")).toHaveValue("E2E Camp");

  await page.getByLabel("Ends").fill("2030-12-13T12:00");
  await page.getByRole("button", { name: "Create event" }).click();
  await page.waitForURL(/\/admin\/events\/[0-9a-f-]+\?created=1/);
  await expect(page.getByText("Event created.")).toBeVisible();

  const { data: ev } = await db().from("events").select("*").eq("slug", slug).single();
  expect(ev.price_cents).toBe(85000);
  expect(ev.starts_at).toBe("2030-12-10T15:00:00+00:00");
  expect(ev.what_to_bring).toEqual(["Bible", "Torch"]);
  expect(ev.published).toBe(false);

  // Not public while a draft.
  expect((await page.request.get(`/events/${slug}`)).status()).toBe(404);

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();
  await page.goto(`/events/${slug}`);
  await expect(page.getByRole("heading", { name: "E2E Camp" })).toBeVisible();
  await expect(page.getByText(/Tue 10 Dec/).first()).toBeVisible();

  await page.goto(`/admin/events/${ev.id}`);
  await page.getByRole("button", { name: "Duplicate" }).click();
  await page.waitForURL((u) => u.pathname !== `/admin/events/${ev.id}` && u.search.includes("created=1"));
  await expect(page.getByLabel("Event name")).toHaveValue("E2E Camp (copy)");
  await expect(page.getByLabel("Web address")).toHaveValue(`${slug}-copy`);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await page.waitForURL(/\/admin\/events\?deleted=1/);
});

test("editor manages a speaker, a post and the announcement bar; can't reach admin-only pages", async ({ page }) => {
  const id = uniq();
  await signInAs(page, "editor");

  await page.goto("/admin/events");
  await expect(page).toHaveURL(/error=forbidden/);

  await page.goto("/admin/speakers/new");
  await page.getByLabel("Name").fill(`Speaker ${id}`);
  await page.getByLabel("Web address").fill(`speaker-${id}`);
  await page.getByLabel("Bio").fill("Loves **youth**.");
  await page.getByRole("button", { name: "Add speaker" }).click();
  await page.waitForURL(/\/admin\/speakers\?saved=1/);
  await expect(page.getByText(`Speaker ${id}`)).toBeVisible();
  await page.goto(`/speakers/speaker-${id}`);
  await expect(page.getByRole("heading", { name: `Speaker ${id}` })).toBeVisible();

  await page.goto("/admin/news/new");
  await page.getByLabel("Title").fill(`Post ${id}`);
  await page.getByLabel("Web address").fill(`post-${id}`);
  await page.getByLabel("Post", { exact: true }).fill("Hello **camp**.");
  await page.getByLabel("Publishing").selectOption("now");
  await page.getByRole("button", { name: "Create post" }).click();
  await page.waitForURL(/\/admin\/news\/[0-9a-f-]+\?created=1/);
  await page.goto(`/news/post-${id}`);
  await expect(page.getByRole("heading", { name: `Post ${id}` })).toBeVisible();

  await page.goto("/admin/news/announcements");
  await page.getByLabel("Message").fill(`Buses leave at 15:00 ${id}`);
  await page.getByLabel("Type").selectOption("urgent");
  await page.getByRole("button", { name: "Add announcement" }).click();
  await expect(page.getByText("Announcement added.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText(`Buses leave at 15:00 ${id}`)).toBeVisible();
  await page.goto("/admin/news/announcements");
  await page.locator("li", { hasText: id }).getByRole("button", { name: "End now" }).click();
  await expect(page.locator("li", { hasText: id }).getByText("Ended")).toBeVisible();
});

test("editor adds the main leader and a team member; About shows them in order", async ({ page }) => {
  const id = uniq();
  await signInAs(page, "editor");

  // The main leader is unique: whoever was lead before gets cleared on save.
  await page.goto("/admin/leaders/new");
  await page.getByLabel("Name").fill(`Pastor ${id}`);
  await page.getByLabel("Role").fill("Senior Pastor");
  await page.getByLabel("Main leader / pastor").check();
  await page.getByLabel("Short bio").fill("Leads the church.");
  await page.getByRole("button", { name: "Add leader" }).click();
  await page.waitForURL(/\/admin\/leaders\?saved=1/);

  await page.goto("/admin/leaders/new");
  await page.getByLabel("Name").fill(`Leader ${id}`);
  await page.getByLabel("Role").fill("Youth Leader");
  await page.getByRole("button", { name: "Add leader" }).click();
  await page.waitForURL(/\/admin\/leaders\?saved=1/);

  const { data: leads } = await db().from("leaders").select("name").eq("is_lead", true);
  expect(leads?.map((l) => l.name)).toEqual([`Pastor ${id}`]);

  await page.goto("/about");
  const lead = page.getByTestId("lead-leader");
  await expect(lead.getByRole("heading", { name: `Pastor ${id}` })).toBeVisible();
  await expect(lead.getByText("Senior Pastor")).toBeVisible();
  await expect(page.getByRole("heading", { name: `Leader ${id}` })).toBeVisible();

  // Clean up so other runs start with a clear "main leader" slot.
  await db().from("leaders").delete().in("name", [`Pastor ${id}`, `Leader ${id}`]);
});
