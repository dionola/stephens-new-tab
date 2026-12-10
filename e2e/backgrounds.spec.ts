import { test, expect, open, shot } from "./fixtures";

test("letterboxd watchlist backdrop with film card (mock)", async ({ page, errors }) => {
  await open(page, { background: { key: "background/letterboxd", data: { username: "mockuser", interval: 0, requireBackdrop: true, info: "full", kenBurns: false, maxRuntime: 0, paused: false } } });
  await expect(page.locator(".Letterboxd-info, .LetterboxdInfo, [class*='Letterboxd'] h1").first()).toBeVisible({ timeout: 15_000 });
  await shot(page, "letterboxd");
});

test("spotify artwork background (mock)", async ({ page, errors }) => {
  await open(page, { background: { key: "background/spotify", data: { layout: "left" } } });
  await expect(page.getByText("Frank Ocean").first()).toBeVisible({ timeout: 10_000 });
  await shot(page, "spotify-background");
});

test("discover: kanji and word stories render offline", async ({ page, errors }) => {
  for (const kind of ["kanji", "word", "personal"]) {
    const weights = Object.fromEntries(["country", "art", "space", "history", "word", "kanji", "personal"].map((k) => [k, k === kind ? 1 : 0]));
    await open(page, { background: { key: "background/discover", data: { weights } } });
    await expect(page.locator(".Discover").first()).toBeVisible({ timeout: 15_000 });
    await shot(page, `discover-${kind}`);
  }
});
