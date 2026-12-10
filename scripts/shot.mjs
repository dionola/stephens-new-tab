// Ad-hoc screenshot helper: node scripts/shot.mjs <out.png> '<json state>' [width] [height]
// state: { background: {...}, widgets: [{key, position, data, display}], focusMode?, wait? }
import { chromium } from "@playwright/test";

const [out, stateJson = "{}", w = "1440", h = "900"] = process.argv.slice(2);
const state = JSON.parse(stateJson);
const url = process.env.APP_URL || "http://localhost:8090/";
const companion = process.env.COMPANION_URL || "http://127.0.0.1:4848";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 });
page.on("console", (m) => m.type() === "error" && console.log("console:", m.text()));
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.addInitScript(([c, fm]) => {
  localStorage.setItem("tablissPlus.companionUrl", c);
  if (fm) localStorage.setItem("tablissPlus.focusMode", JSON.stringify(fm));
}, [companion, state.focusMode ?? null]);
await page.goto(url);
await page.waitForFunction(() => !!window.__tablissPlus);
await page.evaluate((s) => window.__tablissPlus.seed(s), state);
await page.waitForTimeout(state.wait ?? 2500);
await page.screenshot({ path: out });
await browser.close();
console.log("saved", out);
