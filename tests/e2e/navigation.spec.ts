import { expect, test } from "@playwright/test";

// Regression: the sticky bar slides with a transform, which used to trap the
// fixed-position menu inside the bar's height. The panel must fill the screen.
test("menu opens full-screen from the sticky bar and its links work", async ({ page }) => {
  await page.goto("/what-to-expect");
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.getByRole("button", { name: "Menu" }).filter({ visible: true }).last().click();
  const menu = page.getByRole("dialog", { name: "Menu" }).filter({ visible: true });
  await expect(menu).toBeVisible();
  const box = await menu.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(page.viewportSize()!.height - 1);
  await menu.getByRole("link", { name: "Contact us" }).click();
  await expect(page).toHaveURL(/\/contact$/);
});
