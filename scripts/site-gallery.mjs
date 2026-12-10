// Gallery stills for the landing page (site/gallery), taken from the demo build so
// all data is the built-in sample data. Needs the site served on :8077
// (`npm run build:demo && cd site && python3 -m http.server 8077`).
//   node scripts/site-gallery.mjs [name ...]
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const OUT = path.join(new URL("..", import.meta.url).pathname, "site/gallery");
fs.mkdirSync(OUT, { recursive: true });
const URL_ = process.env.DEMO_URL || "http://localhost:8077/demo/";

const places = (topic, extra = {}) => ({
  key: "background/places",
  display: { blur: 0, luminosity: -0.1 },
  data: { topics: [topic], interval: 0, paused: false, showCredit: true, ...extra },
});
const only = (kind) => ({
  key: "background/discover",
  data: { weights: { country: 0, art: 0, space: 0, history: 0, word: 0, kanji: 0, personal: 0, [kind]: 1 } },
});
const clock = (position = "middleCentre", fontSize = 28, data) => ({ key: "widget/time", position, display: { fontSize }, data });

const SHOTS = {
  // Backgrounds
  "bg-places-mountains": { background: places("mountains"), widgets: [clock()] },
  "bg-places-night": { background: places("cities-at-night"), widgets: [clock("bottomLeft", 14)] },
  "bg-places-kyoto": { background: places("kyoto"), widgets: [clock("bottomLeft", 14)] },
  "bg-places-iceland": { background: places("iceland"), widgets: [clock("topRight", 12)] },
  "bg-places-libraries": { background: places("libraries"), widgets: [] },
  "bg-places-nightsky": { background: places("night-sky"), widgets: [clock()] },
  "bg-discover-personal": { background: only("personal"), widgets: [], wait: 9000 },
  "bg-discover-country": { background: only("country"), widgets: [], wait: 9000 },
  "bg-discover-art": { background: only("art"), widgets: [], wait: 9000 },
  "bg-discover-space": { background: only("space"), widgets: [], wait: 9000 },
  "bg-discover-history": { background: only("history"), widgets: [], wait: 9000 },
  "bg-discover-word": { background: only("word"), widgets: [], wait: 9000 },
  "bg-discover-kanji": { background: only("kanji"), widgets: [], wait: 9000 },
  "bg-watchlist": {
    background: { key: "background/letterboxd", data: { username: "demo", interval: 0, requireBackdrop: true, info: "minimal", kenBurns: false, maxRuntime: 0, paused: false } },
    widgets: [clock("topRight", 12)],
    wait: 8000,
  },
  "bg-gradient": {
    background: { key: "background/gradient", data: { from: "#16222a", to: "#3a6073", angle: 135, type: "linear-gradient" } },
    widgets: [clock()],
  },
  // Subject categories
  "cat-big-cats": { background: places("big-cats"), widgets: [clock("bottomLeft", 14)] },
  "cat-underwater": { background: places("underwater"), widgets: [clock("bottomLeft", 14)] },
  "cat-food": { background: places("food"), widgets: [clock("bottomLeft", 14)] },
  "cat-paintings": { background: places("landscape-paintings"), widgets: [clock("bottomLeft", 14)] },
  "cat-nebulae": { background: places("nebulae"), widgets: [clock()] },
  "cat-long-exposure": { background: places("long-exposure"), widgets: [clock()] },
  "cat-birds": { background: places("birds-in-flight"), widgets: [clock("bottomLeft", 14)] },
  "cat-trains": { background: places("trains"), widgets: [clock("bottomLeft", 14)] },
  "cat-mushrooms": { background: places("mushrooms"), widgets: [clock("bottomLeft", 14)] },
  "cat-lightning": { background: places("lightning"), widgets: [clock()] },
  "cat-gardens": { background: places("japanese-gardens"), widgets: [clock("bottomLeft", 14)] },
  "cat-fireworks": { background: places("fireworks"), widgets: [clock()] },
  // Clock and widget styles, over photographs
  "w-mond": { background: places("mountains"), widgets: [{ key: "widget/desktop-clock", position: "middleCentre", data: { preset: "mond" } }] },
  "w-simple-clean": { background: places("lakes"), widgets: [{ key: "widget/desktop-clock", position: "middleCentre", data: { preset: "simple-clean" } }] },
  "w-elegant": { background: places("forests"), widgets: [{ key: "widget/desktop-clock", position: "middleCentre", data: { preset: "elegant" } }] },
  "w-literature": { background: places("libraries"), widgets: [{ key: "widget/literature-clock", position: "middleCentre", display: { fontSize: 22 } }] },
  "w-weather": {
    background: places("clouds-fog"),
    widgets: [clock("middleCentre", 26), { key: "widget/weather", position: "bottomLeft", data: { sentence: true, caption: true, latitude: 35.68, longitude: 139.69, name: "Tokyo", units: "si" } }],
  },
  "w-calendar": { background: places("cities-at-night"), widgets: [clock("middleCentre", 26), { key: "widget/apple-calendar", position: "bottomLeft" }] },
  "w-reminders": { background: places("autumn"), widgets: [{ key: "widget/reminders", position: "middleRight" }, clock("bottomLeft", 14)] },
  "w-notes": { background: places("countryside"), widgets: [{ key: "widget/apple-notes", position: "middleLeft" }] },
  "w-pomodoro": { background: places("deserts"), widgets: [{ key: "widget/pomodoro", position: "middleCentre", display: { fontSize: 20 } }] },
  "w-flashcards": { background: places("temples"), widgets: [{ key: "widget/srs", position: "middleCentre" }] },
  "w-world-clocks": { background: places("skylines"), widgets: [{ key: "widget/world-clocks", position: "bottomCentre" }] },
  "w-day-progress": { background: places("sunsets"), widgets: [{ key: "widget/percent-clock", position: "middleCentre" }] },
  "w-focus": {
    background: places("glaciers"),
    widgets: [clock("middleCentre", 30), { key: "widget/daily-focus", position: "middleCentre", display: { fontSize: 18 } }],
  },
};

const browser = await chromium.launch();
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS);
for (const name of names) {
  const s = SHOTS[name];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", (e) => console.log(name, "pageerror:", e.message));
  await page.addInitScript(() => {
    localStorage.setItem("diurne.testHooks", "1");
    localStorage.setItem("diurne.demoSeeded", "1");
  });
  await page.goto(URL_);
  await page.waitForFunction(() => !!window.__diurne);
  await page.evaluate((st) => window.__diurne.seed({ theme: { cardStyle: "clear" }, ambience: { vignette: true }, ...st }), {
    background: s.background,
    widgets: s.widgets,
  });
  await page.waitForTimeout(s.wait ?? 7000);
  await page.mouse.move(1430, 450);
  await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: "jpeg", quality: 80 });
  await page.close();
  console.log("saved", name);
}
await browser.close();
