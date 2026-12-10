import { test as base, expect, Page } from "@playwright/test";

export const COMPANION = "http://127.0.0.1:4848";
export const SHOTS = "e2e/screenshots";

type Seed = {
  background?: { key: string; data?: unknown };
  widgets?: { key: string; position?: string; data?: unknown }[];
  theme?: unknown;
  ambience?: unknown;
};

/** Load the dashboard offline (only localhost allowed) with a seeded layout. */
export async function open(page: Page, seed: Seed, opts: { focusMode?: unknown; allowExternal?: boolean } = {}) {
  if (!opts.allowExternal) {
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
  }
  await page.addInitScript(
    ([c, fm]) => {
      if (sessionStorage.getItem("seeded")) return;
      localStorage.clear();
      localStorage.setItem("tablissPlus.companionUrl", c as string);
      if (fm) localStorage.setItem("tablissPlus.focusMode", JSON.stringify(fm));
    },
    [COMPANION, opts.focusMode ?? null],
  );
  await page.goto("/");
  await page.waitForFunction(() => !!(window as any).__tablissPlus);
  await page.evaluate((s) => (window as any).__tablissPlus.seed(s), {
    background: { key: "background/colour", data: { colour: "#2c3e50" } },
    ...seed,
  });
  await page.evaluate(() => sessionStorage.setItem("seeded", "1"));
}

/** Screenshot once fade-ins/transitions have finished (infinite loops are ignored). */
export async function shot(page: Page, name: string) {
  await page
    .waitForFunction(
      () => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getComputedTiming().iterations === Infinity),
      undefined,
      { timeout: 5000 },
    )
    .catch(() => {});
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

export const test = base.extend<{ errors: string[] }>({
  errors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await use(errors);
    expect(errors, "uncaught page errors").toEqual([]);
  },
});
export { expect };
