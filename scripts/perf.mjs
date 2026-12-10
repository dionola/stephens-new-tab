// Load-time benchmark: npm run build:web && (cd dist/web && python3 -m http.server 8777) & node scripts/perf.mjs
import { chromium } from "@playwright/test";
const b = await chromium.launch();
const results = [];
for (let i = 0; i < 6; i++) {
  const ctx = await b.newContext();
  const page = await ctx.newPage();
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
  await page.addInitScript(() => { localStorage.setItem("tablissPlus.testHooks", "1"); localStorage.setItem("tablissPlus.companionUrl", "http://127.0.0.1:4848"); });
  await page.goto(process.env.APP_URL || "http://localhost:8777/");
  await page.waitForFunction(() => !!window.__tablissPlus);
  await page.evaluate(() => window.__tablissPlus.seed({ background: { key: "background/colour", data: { colour: "#223" } }, widgets: [{ key: "widget/daily-focus" }, { key: "widget/pomodoro", position: "topRight" }, { key: "widget/reminders", position: "topLeft" }] }));
  const t0 = Date.now();
  await page.reload();
  await page.getByTestId("pomodoro-time").waitFor();
  const wall = Date.now() - t0;
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; const fcp = performance.getEntriesByName("first-contentful-paint")[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), fcp: Math.round(fcp?.startTime ?? -1) }; });
  if (i) results.push({ wall, ...nav }); // skip the first (cold disk cache)
  await ctx.close();
}
await b.close();
const avg = (k) => Math.round(results.reduce((s, r) => s + r[k], 0) / results.length);
console.log(JSON.stringify(results), "\navg widgets-visible", avg("wall"), "ms | DOMContentLoaded", avg("dcl"), "ms | FCP", avg("fcp"), "ms");
