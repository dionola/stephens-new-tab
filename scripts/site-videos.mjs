// Screen recordings for the landing page (site/media), made with the demo build
// (built-in sample data, no personal data). Needs the site served on :8077
// (`npm run build:demo && cd site && python3 -m http.server 8077`).
//   node scripts/site-videos.mjs [clip ...]
// Each clip is recorded with a visible cursor, trimmed to start once the page is ready,
// and encoded to H.264 MP4 plus a JPEG poster with ffmpeg.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const OUT = path.join(ROOT, "site/media");
const TMP = path.join(OUT, ".raw");
fs.mkdirSync(TMP, { recursive: true });
const W = 1440;
const H = 900;

const today = new Date().toLocaleDateString("en-CA");
const focus = {
  prompt: "What is your main focus for today?",
  sync: false,
  suggestReminder: false,
  history: [],
  focus: { text: "Finish the essay draft", date: today, done: false, updatedAt: Date.now() },
};
const LISTENING = {
  background: { key: "background/spotify", data: { layout: "caption", showControls: true, photo: "artist" } },
  widgets: [
    { key: "widget/time", position: "bottomLeft", display: { fontSize: 9 } },
    { key: "widget/daily-focus", position: "bottomLeft", display: { fontSize: 13 }, data: focus },
  ],
  theme: { cardStyle: "clear" },
  ambience: { vignette: true },
};
const CALM = {
  background: { key: "background/places", display: { blur: 0, luminosity: -0.15 }, data: { topics: ["mountains", "lakes", "glaciers"], interval: 0, paused: false, showCredit: true } },
  widgets: [{ key: "widget/time", position: "middleCentre", display: { fontSize: 30 } }],
  theme: { cardStyle: "clear", font: "helvetica-light" },
  ambience: { vignette: true },
};

// A soft round cursor that follows the mouse and pulses on click.
const CURSOR = () => {
  const add = () => {
    if (document.getElementById("__cursor")) return;
    const c = document.createElement("div");
    c.id = "__cursor";
    Object.assign(c.style, {
      position: "fixed", left: "0", top: "0", width: "22px", height: "22px", marginLeft: "-11px", marginTop: "-11px",
      borderRadius: "50%", background: "rgba(255,255,255,.92)", boxShadow: "0 2px 10px rgba(0,0,0,.45), 0 0 0 1.5px rgba(0,0,0,.25)",
      zIndex: "2147483647", pointerEvents: "none", transition: "transform .12s ease", transform: "translate(-100px,-100px)",
    });
    document.documentElement.appendChild(c);
    let x = -100, y = -100, s = 1;
    const draw = () => (c.style.transform = `translate(${x}px,${y}px) scale(${s})`);
    addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; draw(); }, true);
    addEventListener("mousedown", () => { s = 0.7; draw(); }, true);
    addEventListener("mouseup", () => { s = 1; draw(); }, true);
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", add); else add();
};

let mouse = { x: W / 2, y: H / 2 };
async function moveTo(page, x, y, ms = 650) {
  const steps = Math.max(8, Math.round(ms / 16));
  const from = { ...mouse };
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // ease in-out
    await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
    await page.waitForTimeout(16);
  }
  mouse = { x, y };
}
async function click(page, locator, { pause = 500, ms } = {}) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("no box for " + locator);
  await moveTo(page, box.x + box.width / 2, box.y + box.height / 2, ms);
  await page.waitForTimeout(120);
  await page.mouse.down();
  await page.waitForTimeout(90);
  await page.mouse.up();
  await page.waitForTimeout(pause);
}
async function type(page, text, delay = 85) {
  await page.keyboard.type(text, { delay });
}

const CLIPS = {
  // Opening settings, walking the tabs, the Shuffle menu, Undo.
  async tour(page) {
    await page.waitForTimeout(1800);
    await click(page, page.locator(".Overlay a[title*=\"(S)\"]").first(), { pause: 900 });
    for (const t of ["Background", "Widgets", "Look"]) await click(page, page.getByRole("tab", { name: t }), { pause: 1100 });
    await click(page, page.locator(".Studio-shuffle"), { pause: 2200 });
    for (const kind of ["Shuffle all", "Shuffle all"]) {
      await click(page, page.getByRole("button", { name: "Choose what changes" }), { pause: 1300 });
      await click(page, page.getByRole("menuitem", { name: new RegExp(kind) }), { pause: 2600 });
    }
    await click(page, page.getByRole("button", { name: /Undo/ }), { pause: 2200 });
  },
  // Scenes: Calm → Cinema → Listening.
  async scenes(page) {
    await page.waitForTimeout(1200);
    await page.keyboard.press("s");
    await page.waitForTimeout(700);
    await click(page, page.getByRole("tab", { name: "Scenes" }), { pause: 700 });
    for (const name of ["Cinema", "Wander", "Listening"]) {
      await click(page, page.locator(".Scenes-card", { hasText: name }).first(), { pause: 5200 });
    }
    await click(page, page.getByRole("button", { name: "Close settings" }), { pause: 2200 });
  },
  // Command bar: search and play a song.
  async command(page) {
    await page.waitForTimeout(2000);
    await page.keyboard.press("Meta+k");
    await page.waitForTimeout(500);
    await type(page, "play steely");
    await page.waitForTimeout(1300);
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(800);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1600);
    await page.keyboard.press("Meta+k");
    await page.waitForTimeout(400);
    await type(page, "today finish the essay draft");
    await page.waitForTimeout(900);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(2200);
  },
  // Adding a widget and placing it.
  async widgets(page) {
    await page.waitForTimeout(1500);
    await page.keyboard.press("s");
    await page.waitForTimeout(600);
    await click(page, page.getByRole("tab", { name: "Widgets" }), { pause: 700 });
    await click(page, page.getByRole("button", { name: /Add a widget/ }), { pause: 700 });
    await type(page, "weath", 110);
    await page.waitForTimeout(600);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1500);
    for (const pos of ["Top right", "Bottom right"]) {
      await click(page, page.getByRole("radio", { name: pos }), { pause: 1500 });
    }
    await click(page, page.getByRole("button", { name: "Close settings" }), { pause: 2000 });
  },
  // Changing the music: skip, skip, then search for an artist.
  async music(page) {
    await page.waitForTimeout(1500);
    const next = page.getByRole("button", { name: /next/i }).first();
    await click(page, next, { pause: 3800 });
    await click(page, next, { pause: 3800 });
    await page.keyboard.press("Meta+k");
    await page.waitForTimeout(400);
    await type(page, "play clairo");
    await page.waitForTimeout(1200);
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(700);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(4500);
  },
  // Switching backgrounds from the sidebar.
  async backgrounds(page) {
    await page.waitForTimeout(1500);
    await page.keyboard.press("s");
    await page.waitForTimeout(600);
    await click(page, page.getByRole("tab", { name: "Background" }), { pause: 800 });
    for (const name of ["Discover", "Gradient", "Places", "Now playing"]) {
      await click(page, page.getByRole("radio", { name, exact: true }), { pause: 3600 });
    }
    await click(page, page.getByRole("button", { name: "Close settings" }), { pause: 1800 });
  },
  // Look: presets, fonts and colours.
  async look(page) {
    await page.waitForTimeout(1500);
    await page.keyboard.press("s");
    await page.waitForTimeout(600);
    await click(page, page.getByRole("tab", { name: "Look" }), { pause: 800 });
    for (const f of ["Didot", "Futura", "Iowan Old Style"]) await click(page, page.getByRole("radio", { name: f, exact: true }).first(), { pause: 1100 });
    const swatches = page.locator(".Studio-swatches button, .Studio-swatches [role=radio]");
    const n = await swatches.count();
    for (const i of [1, 3, 5].filter((i) => i < n)) await click(page, swatches.nth(i), { pause: 900 });
    await page.waitForTimeout(800);
  },
};

const STATES = { tour: LISTENING, scenes: CALM, command: LISTENING, widgets: CALM, look: LISTENING, music: LISTENING, backgrounds: CALM };

const browser = await chromium.launch();
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CLIPS);

for (const name of wanted) {
  mouse = { x: W * 0.7, y: H * 0.6 };
  // Seed once in a throwaway context so the recorded one starts ready.
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: TMP, size: { width: W, height: H } } });
  const t0 = Date.now();
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(name, "pageerror:", e.message));
  await page.addInitScript(CURSOR);
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.clear();
      localStorage.setItem("diurne.testHooks", "1");
    }
  });
  await page.goto(process.env.DEMO_URL || "http://localhost:8077/demo/");
  await page.waitForFunction(() => !!window.__diurne);
  await page.evaluate((s) => window.__diurne.seed(s), STATES[name]);
  await page.evaluate(() => sessionStorage.setItem("seeded", "1"));
  await page.reload();
  await page.waitForFunction(() => !!window.__diurne);
  await page.waitForTimeout(6500); // photos and fade-ins
  await page.mouse.move(mouse.x, mouse.y);
  const start = (Date.now() - t0) / 1000;
  await CLIPS[name](page);
  const raw = await page.video().path();
  await ctx.close();

  const mp4 = path.join(OUT, `${name}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", start.toFixed(2), "-i", raw,
    "-vf", "fps=30,scale=1440:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "27", "-preset", "slow",
    "-movflags", "+faststart", "-an", mp4]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.3", "-i", mp4, "-frames:v", "1", "-q:v", "4",
    path.join(OUT, `${name}.jpg`)]);
  fs.rmSync(raw);
  console.log("saved", name, (fs.statSync(mp4).size / 1e6).toFixed(1) + " MB");
}
await browser.close();
fs.rmSync(TMP, { recursive: true, force: true });
