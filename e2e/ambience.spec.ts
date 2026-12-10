import { test, expect, open, shot } from "./fixtures";

const GRADIENT = { key: "background/gradient", data: { from: "#33475b", to: "#c59d6b", angle: 135, type: "linear-gradient" } };

test("command bar: open, fuzzy match, run, close", async ({ page, errors }) => {
  await open(page, { background: GRADIENT, widgets: [{ key: "widget/time" }] });
  await page.keyboard.press("Meta+k");
  const input = page.getByRole("textbox", { name: "Command" });
  await expect(input).toBeFocused();
  await shot(page, "palette-empty");

  await input.fill("grain");
  await expect(page.getByRole("option").first()).toContainText("Film grain on");
  await page.keyboard.press("Enter");
  await expect(page.locator(".Palette")).toHaveCount(0);
  await expect(page.locator(".Ambience-grain")).toHaveCount(1);

  // "/" opens it too; Escape closes without toggling settings
  await page.keyboard.press("/");
  await expect(input).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".Palette")).toHaveCount(0);
  await expect(page.locator(".Settings")).toHaveCount(0);
});

test("command bar: reminders, focus mode and web fallbacks", async ({ page, errors }) => {
  await open(page, { background: GRADIENT });
  await page.keyboard.press("Meta+k");
  const input = page.getByRole("textbox", { name: "Command" });

  await input.fill("remind water the plants");
  await expect(page.getByRole("option").first()).toContainText("“water the plants”");
  await page.keyboard.press("Enter");
  await expect(page.locator(".Palette-status")).toHaveText("Added “water the plants” to Reminders");
  await expect(input).toHaveValue("");
  await shot(page, "palette-remind");

  await input.fill("focus 45");
  await page.keyboard.press("Enter");
  await expect(page.locator(".Palette-status")).toHaveText("Focus Mode on for 45 minutes");
  const fm = await page.evaluate(() => JSON.parse(localStorage.getItem("diurne.focusMode") || "{}"));
  expect(fm.active).toBe(true);
  expect(Math.round((fm.endsAt - fm.startedAt) / 60000)).toBe(45);
  // End it again (the mock companion's state is shared between tests)
  await page.keyboard.press("Escape"); // focus overlay may have taken focus
  await page.evaluate(() => window.dispatchEvent(new Event("plus:palette")));
  await page.getByRole("textbox", { name: "Command" }).fill("end focus");
  await page.keyboard.press("Enter");
  await expect(page.locator(".Palette-status")).toHaveText("Focus Mode ended");
  await page.getByRole("textbox", { name: "Command" }).fill("");

  await input.fill("github.com");
  await expect(page.getByRole("option").first()).toContainText("Open github.com");
  await input.fill("pick me something to watch");
  await expect(page.getByRole("option").first()).toContainText("Ask Claude");
  await input.fill("best ramen in tokyo");
  await expect(page.getByRole("option").first()).toContainText("Search the web");
  await expect(page.getByRole("option", { name: /Search the web/ })).toBeVisible();
  await expect(page.getByRole("option", { name: /Ask Claude “best ramen/ })).toBeVisible();
});

test("command bar: Claude answers inline, even when typing immediately", async ({ page, errors }) => {
  await open(page, { background: GRADIENT });
  await page.keyboard.press("Meta+k");
  await page.keyboard.type("ask what's on my reminders?"); // no wait for the input
  await expect(page.getByRole("textbox", { name: "Command" })).toHaveValue("ask what's on my reminders?");
  await page.keyboard.press("Enter");
  await expect(page.locator(".Palette-answer")).toContainText(/reminder/i, { timeout: 10000 });
  await shot(page, "palette-claude");
});

test("scenes: apply, keep settings, undo", async ({ page, errors }) => {
  await open(page, {
    background: GRADIENT,
    widgets: [
      { key: "widget/time", position: "topLeft", display: { fontSize: 30 } },
      { key: "widget/message", position: "bottomCentre", data: { messages: ["Hello"] } },
    ],
  });
  await page.keyboard.press("s");
  await page.getByRole("tab", { name: "Scenes" }).click();
  await expect(page.getByRole("tab", { name: "Scenes" })).toHaveAttribute("aria-selected", "true");
  await shot(page, "scenes-settings");

  await page.getByRole("button", { name: /^Deep work/ }).click();
  await expect(page.getByRole("button", { name: /^Deep work/ })).toHaveClass(/applied/);
  const after = await page.evaluate(() => {
    const t = (window as any).__diurne;
    return { bg: t.get("background").key, quote: t.get("widget/w1"), amb: t.get("data/plus-ambience") };
  });
  expect(after.bg).toBe("background/gradient"); // Deep work keeps the background
  expect(after.quote).toBeNull();
  expect(after.amb.vignette).toBe(true);

  await page.getByRole("button", { name: "Undo" }).click();
  const undone = await page.evaluate(() => {
    const t = (window as any).__diurne;
    return { quote: t.get("widget/w1"), time: t.get("widget/w0"), amb: t.get("data/plus-ambience") };
  });
  expect(undone.quote?.key).toBe("widget/message");
  expect(undone.time.display).toMatchObject({ position: "topLeft", fontSize: 30 });
  expect(undone.amb.vignette).toBeFalsy();

  // Save the current layout as a custom scene
  await page.getByPlaceholder("Name this layout to keep it").fill("Mornings");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Mornings/ })).toBeVisible();
});

test("ambience: idle hide, cinemascope frame, layers", async ({ page, errors }) => {
  await open(page, {
    background: GRADIENT,
    widgets: [{ key: "widget/time" }],
    ambience: { idleHide: 5, letterbox: true, grain: true, vignette: true, drift: true },
  });
  const dash = page.locator(".Dashboard");
  await expect(dash).toHaveClass(/plus-letterbox/);
  await expect(dash).toHaveClass(/plus-drift/);
  const frame = await page.locator(".Background").boundingBox();
  expect(frame!.y).toBeGreaterThan(50); // 1440x900 → ~85px bars
  await expect(page.locator(".Ambience-vignette")).toHaveCount(1);

  await page.mouse.move(10, 10);
  await expect(dash).not.toHaveClass(/plus-idle/);
  await expect(dash).toHaveClass(/plus-idle/, { timeout: 8000 });
  await expect(page.locator(".Widget").first()).toHaveCSS("opacity", "0", { timeout: 4000 });
  await page.mouse.move(200, 200);
  await expect(dash).not.toHaveClass(/plus-idle/);
});

test("quiet widget styles", async ({ page, errors }) => {
  await open(page, {
    background: GRADIENT,
    widgets: [
      { key: "widget/percent-clock", position: "bottomLeft", data: { spans: ["day", "week", "year"], workStart: 9, workEnd: 17, minimal: true } },
      { key: "widget/steps", position: "bottomRight", data: { style: "line", showWeek: false } },
      { key: "widget/time" },
    ],
  });
  await expect(page.locator(".PercentClock.minimal")).toContainText(/Day \d+%/);
  await expect(page.locator(".PercentClock .plus-progress")).toHaveCount(0);
  await expect(page.locator(".StepsWidget.line")).toContainText(/steps/);
  await shot(page, "quiet-widgets");
});

test("captions: now playing, next event and today's focus", async ({ page, errors }) => {
  const today = await page.evaluate(() => 0).then(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  await open(page, {
    background: GRADIENT,
    widgets: [
      { key: "widget/spotify", position: "bottomLeft", data: { style: "caption", hideWhenIdle: false, showControls: true, showProgress: true } },
      { key: "widget/apple-calendar", position: "bottomRight", data: { showTomorrow: true, hidden: [], hidePast: true, max: 8, style: "caption" } },
      {
        key: "widget/daily-focus",
        position: "topLeft",
        data: { focus: { text: "Finish the essay", date: today, done: false, updatedAt: Date.now() }, history: [], prompt: "?", sync: false, suggestReminder: false, caption: true },
      },
      { key: "widget/time", position: "middleCentre" },
    ],
    ambience: { idleHide: 5 },
  });
  const song = page.locator(".SpotifyWidget.style-caption");
  await expect(song.locator(".plus-caption-title")).toHaveText(/Nights|Pink \+ White|Ivy/);
  await expect(song.locator(".plus-caption-sub")).toHaveText("Frank Ocean");
  await expect(page.locator(".CalendarWidget.style-caption .plus-caption-kicker")).toHaveText(/Now|In \d|Later|Today|Tomorrow/);
  await expect(page.locator(".DailyFocus.style-caption .plus-caption-title")).toHaveText("Finish the essay");
  await shot(page, "captions");

  // Next track updates the caption
  const before = await song.locator(".plus-caption-title").textContent();
  await page.mouse.move(300, 300); // idle-hide is on: make sure the controls are awake
  await song.getByRole("button", { name: "Next" }).click();
  await expect(song.locator(".plus-caption-title")).not.toHaveText(before!);

  // Mark focus done
  await page.mouse.move(320, 320);
  await page.locator(".DailyFocus").getByRole("button", { name: "Mark done" }).click();
  await expect(page.locator(".DailyFocus .plus-caption-kicker")).toContainText("Done today");

  // When idle, captions stay and the clock fades
  await page.mouse.move(5, 5);
  await expect(page.locator(".Dashboard")).toHaveClass(/plus-idle/, { timeout: 8000 });
  await page.waitForTimeout(1800);
  await expect(page.locator(".Widget", { has: page.locator(".Time, h1") }).first()).toHaveCSS("opacity", "0");
  await expect(page.locator(".Widget", { has: song }).first()).toHaveCSS("opacity", "1");
  await expect(song.locator(".plus-caption-controls")).toHaveCSS("opacity", "0");
});

test("spotify background: caption layout with album art, falls back without an artist photo", async ({ page, errors }) => {
  await open(page, { background: { key: "background/spotify", data: { layout: "caption", showControls: true, photo: "artist" } } });
  const bg = page.locator(".SpotifyBackground");
  await expect(bg.locator(".plus-caption-title")).toHaveText(/Nights|Pink \+ White|Ivy/);
  await expect(bg.locator(".plus-caption-sub")).toHaveText("Frank Ocean");
  await expect(bg.locator(".SpotifyBackground-thumb")).toHaveCount(1);
  // Network is blocked in tests: no photo, no credit, blurred artwork stays.
  await page.waitForTimeout(1500);
  await expect(bg).not.toHaveClass(/has-photo/);
  await expect(bg.locator(".SpotifyBackground-credit")).toHaveCount(0);
});

test("music: search and play a song, swap playlists, pin settings", async ({ page, errors }) => {
  await open(page, { background: { key: "background/spotify", data: { layout: "caption", showControls: true, photo: "artwork" } } });
  const bg = page.locator(".SpotifyBackground");
  await expect(bg.locator(".plus-caption-title")).toHaveText(/Nights|Pink \+ White|Ivy/);
  // the search button by the controls opens the command bar in music mode
  await page.mouse.move(400, 400);
  await bg.getByRole("button", { name: "Search music" }).click();
  const input = page.getByLabel("Command", { exact: true });
  await expect(input).toHaveValue("play ");
  await expect(page.getByRole("option", { name: /Late night drives/ })).toBeVisible();
  await expect(page.getByRole("option", { name: /Sunday morning/ })).toBeVisible();
  await input.pressSequentially("ivy");
  await expect(page.getByRole("option").first()).toContainText("Ivy");
  await expect(page.getByRole("option", { name: /Search “ivy” in Spotify/ })).toBeVisible();
  await shot(page, "music-search");
  await input.press("Enter");
  await expect(page.getByRole("dialog", { name: "Command bar" })).toHaveCount(0);
  await expect(bg.locator(".plus-caption-title")).toHaveText("Ivy");

  // playlists verb filters by name
  await page.keyboard.press("Meta+k");
  await page.getByLabel("Command", { exact: true }).pressSequentially("playlist sunday");
  await expect(page.getByRole("option")).toHaveCount(1);
  await expect(page.getByRole("option")).toContainText("Sunday morning");
  await page.keyboard.press("Escape");

  // settings show pinned playlists and the connected account
  await page.keyboard.press("s");
  await page.getByRole("tab", { name: "Background" }).click();
  await expect(page.getByText("Late night drives")).toBeVisible();
  await expect(page.getByText(/Connected\. ⌘K/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("settings sidebar: tabs, add and remove a widget, shuffle and undo", async ({ page, errors }) => {
  await open(page, { background: GRADIENT, widgets: [{ key: "widget/time", position: "middleCentre" }] });
  await page.keyboard.press("s");
  const sidebar = page.getByRole("complementary", { name: "Settings" });
  await expect(sidebar).toBeVisible();
  await expect(sidebar).not.toContainText(/tabliss/i);

  await page.getByRole("tab", { name: "Widgets" }).click();
  await page.getByRole("button", { name: "Add a widget" }).click();
  await page.getByLabel("Find a widget").fill("weath");
  await page.keyboard.press("Enter");
  await expect(page.locator(".Studio-item")).toHaveCount(2);
  // the new widget opens with its settings; move it to the top right
  await page.getByRole("radio", { name: "Top right" }).click();
  await expect(page.locator(".Studio-item.open .Studio-chip")).toHaveText("Top right");
  await shot(page, "settings-widgets");
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await page.getByRole("button", { name: /Remove Weather\?/ }).click();
  await expect(page.locator(".Studio-item")).toHaveCount(1);

  await page.getByRole("tab", { name: "Look" }).click();
  await page.getByRole("radio", { name: "Solid" }).click();
  expect(await page.evaluate(() => (window as any).__diurne.get("data/plus-theme").cardStyle)).toBe("solid");
  await shot(page, "settings-look");

  const before = await page.evaluate(() => JSON.stringify((window as any).__diurne.get("data/plus-theme")));
  await page.getByRole("button", { name: "Choose what changes" }).click();
  await page.getByRole("menuitem", { name: /Shuffle look/ }).click();
  const shuffled = await page.evaluate(() => JSON.stringify((window as any).__diurne.get("data/plus-theme")));
  expect(shuffled).not.toBe(before);
  await page.getByRole("button", { name: /Undo/ }).click();
  expect(await page.evaluate(() => JSON.stringify((window as any).__diurne.get("data/plus-theme")))).toBe(before);

  await page.getByRole("button", { name: "Close settings" }).click();
  await expect(sidebar).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("shuffle: inside the background, widgets and background, each undoable", async ({ page, errors }) => {
  await open(page, { background: GRADIENT, widgets: [{ key: "widget/time", position: "middleCentre" }] });
  await page.keyboard.press("s");
  const read = () =>
    page.evaluate(() => {
      const g = (window as any).__diurne.get;
      const bg = g("background");
      return { id: bg.id, key: bg.key, data: JSON.stringify(g(`data/${bg.id}`)) };
    });
  const position = () => page.locator(".Widgets .Widget:has(.Time)").evaluate((el) => el.parentElement!.className);
  const keys = () =>
    page.evaluate(() => (window as any).__diurne.widgets().map((w: any) => w.key).sort().join());
  const undo = () => page.getByRole("button", { name: /Undo/ }).click();

  await page.getByRole("tab", { name: "Background" }).click();
  const before = await read();
  await page.getByRole("button", { name: "Shuffle inside" }).click();
  const inside = await read();
  expect(inside.key).toBe(before.key);
  expect(inside.data).not.toBe(before.data);
  await shot(page, "shuffle-inside");
  await undo();
  expect((await read()).data).toBe(before.data);

  await page.getByRole("button", { name: "Shuffle background" }).click();
  const changed = await read();
  expect(changed.key !== before.key || changed.data !== before.data).toBe(true);
  await undo();
  expect(await read()).toMatchObject({ id: before.id, key: before.key, data: before.data });

  await page.getByRole("tab", { name: "Widgets" }).click();
  const spot = await position();
  const had = await keys();
  await page.getByRole("button", { name: "Shuffle widgets" }).click();
  await expect.poll(position).not.toBe(spot);
  expect(await keys()).not.toBe(had);
  expect(await keys()).toContain("widget/time");
  await shot(page, "shuffle-widgets");
  await undo();
  await expect.poll(position).toBe(spot);
  expect(await keys()).toBe(had);

  await page.getByRole("tab", { name: "Scenes" }).click();
  await page.getByRole("button", { name: "Choose what changes" }).click();
  await shot(page, "shuffle-menu");
  await page.keyboard.press("Escape");
  await page.keyboard.press("s");
  for (let i = 0; i < 6; i++) {
    await page.getByRole("button", { name: "Shuffle all" }).click();
  }
  await shot(page, "shuffle-all");
  expect(errors).toEqual([]);
});

test("auto shuffle: every new tab, on a timer, and away from home", async ({ page, errors }) => {
  await open(page, { background: GRADIENT, widgets: [{ key: "widget/time", position: "middleCentre" }] });
  const colours = () => page.locator(".Gradient").evaluate((el: HTMLElement) => el.style.backgroundImage);
  const original = await colours();

  await page.keyboard.press("s");
  await page.getByRole("tab", { name: "More" }).click();
  await page.getByLabel("How often").selectOption("tab");
  await shot(page, "auto-shuffle");
  await page.getByRole("button", { name: "Close settings" }).click();
  expect(await colours()).toBe(original);

  await page.reload();
  await expect.poll(colours).not.toBe(original);
  const reloaded = await colours();

  // On a timer, paused while settings are open.
  await page.keyboard.press("s");
  await page.getByLabel("How often").selectOption("every");
  await page.getByLabel("How often: amount").fill("5");
  await page.getByLabel("How often: unit").selectOption("seconds");
  await page.waitForTimeout(6500);
  expect(await colours()).toBe(reloaded);
  await page.getByRole("button", { name: "Close settings" }).click();
  await expect.poll(colours, { timeout: 8000 }).not.toBe(reloaded);

  // Home: every new tab. Elsewhere: never.
  await page.keyboard.press("s");
  await page.locator(".AutoShuffle select").first().selectOption("tab");
  await page.getByRole("switch", { name: /Different when I'm out/ }).click(); // turns on once the network is known
  await expect(page.getByText("You're at home now.")).toBeVisible();
  await expect(page.getByLabel("Everywhere else")).toHaveValue("off");
  await shot(page, "auto-shuffle-home");
  await page.getByRole("button", { name: "Close settings" }).click();
  const atHome = await colours();
  await page.reload();
  await expect.poll(colours).not.toBe(atHome);

  await page.evaluate(() => {
    const d = (window as any).__diurne;
    d.put("data/plus-auto-shuffle", { ...d.get("data/plus-auto-shuffle"), home: "somewhere-else" });
  });
  await page.waitForTimeout(500);
  const out = await colours();
  await page.reload();
  await page.waitForTimeout(2000);
  expect(await colours()).toBe(out);
  expect(errors).toEqual([]);
});
