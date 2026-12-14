import { expect, test } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { liveBooking, liveEvent, signInAs } from "./helpers";
import { writeQrVideo } from "./qr-video";

// Chromium's fake camera plays a video of a real ticket QR code.
const video = join(tmpdir(), "lyc-e2e-qr.y4m");
test.use({
  viewport: { width: 412, height: 900 },
  permissions: ["camera"],
  launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${video}`] },
});

test("scanning a ticket's QR code finds the booking", async ({ page }) => {
  const { eventId, id } = await liveEvent();
  const booking = await liveBooking(eventId, `Scan${id}`);
  writeQrVideo(booking.reference, video);

  await signInAs(page, "checkin");
  await page.goto(`/admin/check-in?event=${eventId}`);
  await page.getByRole("button", { name: "Scan tickets" }).click();
  await expect(page.getByText(`Scan${id} Tester`)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(booking.reference)).toBeVisible();
  await page.getByRole("button", { name: "Mark arrived" }).click();
  await expect(page.getByText(/Arrived \d\d:\d\d/)).toBeVisible();
});
