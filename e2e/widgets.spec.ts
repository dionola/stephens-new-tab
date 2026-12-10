import { test, expect, open, shot } from "./fixtures";

test("productivity extras render together", async ({ page, errors }) => {
  await open(page, {
    widgets: [
      { key: "widget/world-clocks", position: "topCentre" },
      { key: "widget/percent-clock", position: "middleLeft" },
      { key: "widget/habits", position: "bottomLeft" },
      { key: "widget/countdown", position: "bottomRight", data: { items: [{ title: "Trip to Kyoto", date: "2099-04-01", emoji: "🗾" }], showPast: false } },
      { key: "widget/mantra", position: "middleCentre", data: { custom: "Small steps every day.", includeDefaults: false, every: "day" } },
      { key: "widget/breathe", position: "middleRight" },
    ],
  });
  await expect(page.getByText("Tokyo")).toBeVisible();
  await expect(page.getByText("Year", { exact: true })).toBeVisible();
  await expect(page.getByText("72")).toBeVisible();
  await expect(page.getByText("Trip to Kyoto")).toBeVisible();
  await expect(page.getByText("Small steps every day.")).toBeVisible();
  // habit toggle
  const read = page.getByTitle("Done today").first();
  await read.click();
  await expect(read).toHaveClass(/done/);
  // breathing starts on click
  await page.getByText(/Breathe —/).click();
  await expect(page.getByText(/Breathe in · \d/)).toBeVisible();
  await shot(page, "extras");
});

test("desktop clock presets", async ({ page, errors }) => {
  for (const preset of ["mond", "simple-clean", "elegant", "words"]) {
    await open(page, { widgets: [{ key: "widget/desktop-clock", data: { preset, hour12: true, name: "", showPlayer: false } }], theme: { cardStyle: "clear", font: "quicksand" } });
    await expect(page.locator(".DesktopClock")).toBeVisible();
    await shot(page, `clock-${preset}`);
  }
});

test("theme presets change the accent and font variables", async ({ page, errors }) => {
  await open(page, { widgets: [{ key: "widget/pomodoro" }], theme: { cardStyle: "clear", font: "quicksand", accent: "#fa7e00", corners: "round", photoMatch: false, textShadow: true } });
  const vars = await page.evaluate(() => {
    const el = document.querySelector("[class*='plus-theme-']") as HTMLElement;
    return { accent: el?.style.getPropertyValue("--plus-accent"), font: el?.style.getPropertyValue("--plus-font") };
  });
  expect(vars.accent).toBe("#fa7e00");
  expect(vars.font).toContain("Quicksand");
});

test("settings panel lists all Plus widgets", async ({ page, errors }) => {
  await open(page, {});
  await page.getByTitle(/Settings/i).first().click();
  await page.getByRole("tab", { name: "Widgets" }).click();
  await page.getByRole("button", { name: "Add a widget" }).click();
  const names = (await page.locator(".Studio-picker .Studio-tile").allTextContents()).join("|");
  for (const name of ["Today's focus", "Pomodoro", "Focus mode", "Flashcards", "Steps", "Habits", "World clocks", "Now playing", "Calendar"]) {
    expect(names).toContain(name);
  }
});
