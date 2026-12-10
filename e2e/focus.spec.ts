import { test, expect, open, shot } from "./fixtures";

test("daily focus: set, complete and clear", async ({ page, errors }) => {
  await open(page, { widgets: [{ key: "widget/daily-focus", data: { focus: null, history: [], prompt: "What is your main focus for today?", sync: false, suggestReminder: false } }] });
  const input = page.getByLabel("Today's focus");
  await input.fill("Write the e2e suite");
  await input.press("Enter");
  await expect(page.getByText("Write the e2e suite")).toBeVisible();
  await page.getByLabel("Mark done").click();
  await expect(page.getByLabel("Mark not done")).toBeVisible();
  await shot(page, "daily-focus");
  await page.reload();
  await expect(page.getByText("Write the e2e suite")).toBeVisible(); // persisted
  await page.getByTitle("Clear").click();
  await expect(page.getByLabel("Today's focus")).toBeVisible();
});

test("pomodoro: start, pause, resume, skip", async ({ page, errors }) => {
  await open(page, { widgets: [{ key: "widget/pomodoro" }] });
  const time = page.getByTestId("pomodoro-time");
  await expect(time).toHaveText("25:00");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(time).not.toHaveText("25:00", { timeout: 3000 });
  await expect(page).toHaveTitle(/2[45]:\d\d/);
  await page.getByRole("button", { name: "Pause" }).click();
  const paused = await time.textContent();
  await page.waitForTimeout(1500);
  await expect(time).toHaveText(paused!);
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await shot(page, "pomodoro");
  await page.getByTitle("Skip").click();
  await expect(time).toHaveText("5:00");
});

test("focus mode: start a session, overlay appears, end it", async ({ page, errors }) => {
  await open(page, { widgets: [{ key: "widget/focus-mode" }] });
  await page.getByRole("radio", { name: "25m" }).click();
  await page.getByRole("button", { name: /Start focusing/ }).click();
  const overlay = page.getByRole("dialog", { name: "Focus mode" });
  await expect(overlay).toBeVisible();
  await shot(page, "focus-mode-overlay");
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("tablissPlus.focusMode") || "{}"));
  expect(stored.active).toBe(true);
  expect(stored.endsAt - Date.now()).toBeGreaterThan(24 * 60_000);
  await overlay.getByRole("button", { name: /End session/ }).click();
  await expect(overlay).toBeHidden();
});

test("srs: review N5 kanji with keyboard", async ({ page, errors }) => {
  await open(page, { widgets: [{ key: "widget/srs", data: { source: "n5", newPerDay: 5, perTab: 2 } }] });
  await expect(page.getByText("JLPT N5 Kanji")).toBeVisible();
  await page.keyboard.press(" ");
  await expect(page.getByText("one", { exact: false }).first()).toBeVisible();
  await shot(page, "srs-revealed");
  await page.keyboard.press("3");
  await expect(page.getByRole("button", { name: /Show answer/ })).toBeVisible();
  await page.getByRole("button", { name: /Show answer/ }).click();
  await page.getByRole("button", { name: /Easy/ }).click();
  await expect(page.getByText(/2 reviewed/)).toBeVisible();
  const data = await page.evaluate(() => (window as any).__tablissPlus.get("data/w0"));
  expect(Object.keys(data.progress.states)).toHaveLength(2);
});
