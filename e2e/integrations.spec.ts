import { test, expect, open, shot, COMPANION } from "./fixtures";

test("reminders from the companion: list, add, complete", async ({ page, errors }) => {
  await open(page, { widgets: [{ key: "widget/reminders", position: "topRight" }] });
  await expect(page.getByText("Book dentist appointment")).toBeVisible();
  const add = page.getByLabel("New reminder");
  await add.fill("Buy film for camera");
  await add.press("Enter");
  await expect(page.getByText("Buy film for camera")).toBeVisible();
  await shot(page, "reminders");
  await page.getByLabel("Complete Buy film for camera").click();
  await expect(page.getByText("Buy film for camera")).toBeHidden({ timeout: 5000 });
});

test("spotify widget styles render now playing", async ({ page, errors }) => {
  for (const style of ["card", "pill", "mond", "monstercat"]) {
    await open(page, { widgets: [{ key: "widget/spotify", position: "bottomLeft", data: { style, hideWhenIdle: false, showControls: true, showProgress: true } }] });
    await expect(page.getByText(/Frank Ocean/i).first()).toBeVisible();
    await shot(page, `spotify-${style}`);
  }
});

test("calendar, notes, steps and ask claude", async ({ page, errors }) => {
  await open(page, {
    widgets: [
      { key: "widget/apple-calendar", position: "topLeft" },
      { key: "widget/apple-notes", position: "topRight" },
      { key: "widget/steps", position: "bottomLeft" },
      { key: "widget/ask-claude", position: "bottomRight" },
    ],
  });
  await expect(page.getByText("Mum's birthday")).toBeVisible(); // all-day: visible at any time of day
  await expect(page.getByTestId("steps-today")).toHaveText("7,480");
  const ask = page.getByLabel("Ask Claude");
  await ask.fill("Which reminder is most urgent?");
  await ask.press("Enter");
  await expect(page.getByText(/Book dentist appointment/).last()).toBeVisible({ timeout: 10_000 });
  await shot(page, "integrations");
});

test("companion offline shows a helpful notice, not a crash", async ({ page, errors }) => {
  await page.addInitScript(() => localStorage.setItem("tablissPlus.companionUrl", "http://127.0.0.1:1"));
  await open(page, { widgets: [{ key: "widget/reminders" }] });
  await page.evaluate(() => localStorage.setItem("tablissPlus.companionUrl", "http://127.0.0.1:1"));
  await page.reload();
  await expect(page.getByText(/companion/i).first()).toBeVisible({ timeout: 10_000 });
});

test("companion rejects requests from other websites", async ({ request }) => {
  const r = await request.get(`${COMPANION}/reminders`, { headers: { "X-Tabliss": "1", Origin: "https://evil.example" } });
  expect(r.status()).toBe(403);
});
