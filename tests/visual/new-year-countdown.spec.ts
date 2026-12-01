import { expect, test } from "@playwright/test";
import { prepareHoliday } from "./holiday-fixture";

test.use({ timezoneId: "America/Los_Angeles" });

test("the Moscow countdown changes to a greeting at midnight without reloading", async ({ page }, testInfo) => {
  await prepareHoliday(page, "2026-12-31T20:59:40Z");
  await page.clock.pauseAt(new Date("2026-12-31T20:59:58Z"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const timer = page.getByRole("timer", { name: "До Нового года" });
  await expect(timer.locator("strong")).toHaveText(["00", "00", "00", "02"]);
  const panel = page.getByRole("region", { name: "Новогодняя орбита" });
  await panel.screenshot({ path: testInfo.outputPath("countdown.png") });
  await page.clock.runFor(1_000);
  await expect(timer.locator("strong").last()).toHaveText("01");
  await page.clock.runFor(1_000);
  await expect(timer).toHaveCount(0);
  await expect(panel.getByRole("heading", { name: "С Новым 2027 годом!" })).toBeVisible();
  await expect(panel.locator("[aria-live=polite]")).toHaveText("С Новым 2027 годом!");
  await panel.screenshot({ path: testInfo.outputPath("greeting.png") });
  await page.setViewportSize({ width: 320, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Праздничное оформление: включено" }).click();
  await expect(panel).toHaveCount(0);
});

test("the first day of the Moscow winter season counts all 31 December days", async ({ page }) => {
  await prepareHoliday(page, "2026-11-30T21:00:00Z");
  await page.clock.setFixedTime(new Date("2026-11-30T21:00:00Z"));
  await page.goto("/");
  await expect(page.getByRole("timer").locator("strong")).toHaveText(["31", "00", "00", "00"]);
});

test("seasonal greeting is available on direct visits and ends with the winter season", async ({ page }) => {
  await prepareHoliday(page, "2028-01-10T20:59:00Z");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "С Новым 2028 годом!" })).toBeVisible();
  await page.clock.setSystemTime(new Date("2028-01-10T21:00:00Z"));
  await page.reload();
  await expect(page.getByRole("button", { name: "Праздничное оформление: включено" })).toBeEnabled();
  await expect(page.getByRole("region", { name: "Новогодняя орбита" })).toHaveCount(0);
});
