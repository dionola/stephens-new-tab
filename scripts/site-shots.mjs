// Screenshots for the landing page (site/assets), taken against the MOCK companion
// so no personal data appears. Run with the dev server on 8090 and `npm run companion:mock`.
import { chromium } from "@playwright/test";

const OUT = new URL("../site/assets/", import.meta.url).pathname;
const browser = await chromium.launch();

async function shot(name, state, after) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.log(name, "pageerror:", e.message));
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    localStorage.clear();
    localStorage.setItem("diurne.companionUrl", "http://127.0.0.1:4848");
  });
  await page.goto("http://localhost:8090/");
  await page.waitForFunction(() => !!window.__diurne);
  await page.evaluate((s) => { window.__diurne.seed(s); sessionStorage.setItem("seeded", "1"); }, state);
  await page.waitForTimeout(state.wait ?? 7000);
  await page.mouse.move(1500, 120);
  if (after) await after(page);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}${name}.jpg`, type: "jpeg", quality: 86 });
  await page.close();
  console.log("saved", name);
}

const listening = {
  background: { key: "background/spotify", data: { layout: "caption", showControls: true, photo: "artist" } },
  widgets: [
    { key: "widget/time", position: "bottomLeft", display: { fontSize: 9 } },
    { key: "widget/daily-focus", position: "bottomLeft", display: { fontSize: 13 }, data: { prompt: "What is your main focus for today?", sync: false, suggestReminder: false, history: [], focus: { text: "Finish the essay draft", date: new Date().toLocaleDateString("en-CA"), done: false, updatedAt: Date.now() } } },
  ],
  theme: { cardStyle: "clear" },
  ambience: { vignette: true },
};

const calm = {
  background: { key: "background/places", display: { blur: 0, luminosity: -0.15 }, data: { topics: ["mountains", "lakes", "glaciers"], interval: 0, paused: false, showCredit: true } },
  widgets: [
    { key: "widget/time", position: "middleCentre", display: { fontSize: 30 } },
    { key: "widget/weather", position: "bottomLeft", data: { sentence: true, caption: true, latitude: 46.02, longitude: 7.75, name: "Zermatt", units: "si" } },
  ],
  theme: { cardStyle: "clear", font: "helvetica-light" },
  ambience: { vignette: true },
};

// Hero: just the photograph; the page's headline is the caption.
await shot("hero", { background: { key: "background/places", display: { blur: 0, luminosity: -0.1 }, data: { topics: ["mountains", "lakes", "glaciers", "clouds-fog"], interval: 0, paused: false, showCredit: true } }, widgets: [] }, async (p) => {
  // Print the credit (it goes in the site footer), then hide it in the image.
  console.log("hero credit:", (await p.locator(".Places-credit").innerText()).replace(/\s+/g, " "));
  console.log("hero link:", await p.locator(".Places-credit a").first().getAttribute("href"));
  await p.addStyleTag({ content: ".Overlay,.Places-credit{display:none!important}" });
});
await shot("listening", listening);
await shot("calm", calm);
await shot("settings", listening, async (p) => {
  await p.keyboard.press("s");
  await p.getByRole("tab", { name: "Look" }).click();
});
await shot("command", listening, async (p) => {
  await p.keyboard.press("Meta+k");
  await p.getByLabel("Command", { exact: true }).pressSequentially("play frank");
  await p.waitForTimeout(800);
});
await browser.close();
