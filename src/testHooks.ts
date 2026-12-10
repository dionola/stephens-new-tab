import { DB } from "./lib";
import { selectWidgets } from "./db/select";
import { cache, db, WidgetDisplay } from "./db/state";

type Seed = {
  background?: { key: string; data?: unknown; display?: { blur?: number; luminosity?: number } };
  widgets?: { key: string; position?: WidgetDisplay["position"]; data?: unknown; display?: Partial<WidgetDisplay> }[];
  theme?: unknown;
  ambience?: unknown;
};

/**
 * Test hooks used by Playwright e2e tests and the screenshot script to set up
 * a dashboard deterministically. Only installed in dev builds or when the
 * `diurne.testHooks` localStorage flag is set.
 */
export function installTestHooks() {
  let enabled = DEV;
  try {
    enabled ||= localStorage.getItem("diurne.testHooks") === "1";
  } catch {}
  if (!enabled) return;

  (window as any).__diurne = {
    seed(seed: Seed) {
      DB.atomic(db, (trx) => {
        for (const [key] of DB.prefix(db, "widget/")) DB.put(trx, key as `widget/${string}`, null as any);
        if (seed.background) {
          DB.put(trx, "background", {
            id: "bg-test",
            key: seed.background.key,
            display: { blur: 0, luminosity: 0, ...seed.background.display },
          });
          DB.put(trx, "data/bg-test", seed.background.data);
          DB.del(cache, "bg-test");
        }
        (seed.widgets ?? []).forEach((w, i) => {
          const id = `w${i}`;
          DB.put(trx, `widget/${id}`, {
            id,
            key: w.key,
            order: i,
            display: { position: w.position ?? "middleCentre", ...w.display },
          });
          DB.put(trx, `data/${id}`, w.data);
          DB.del(cache, id);
        });
        if (seed.theme !== undefined) DB.put(trx, "data/plus-theme", seed.theme);
        DB.put(trx, "data/plus-ambience", seed.ambience ?? {});
      });
    },
    get: (key: string) => DB.get(db, key as any),
    widgets: () => selectWidgets(),
    put: (key: string, val: unknown) => DB.put(db, key as any, val as any),
  };
}
