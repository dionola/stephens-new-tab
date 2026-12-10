import { createId } from "../db/action";
import { cache, db } from "../db/state";
import { DB } from "../lib";
import { defaultData as gradientDefaults } from "../plugins/backgrounds/gradient/types";
import { defaultData as placesDefaults } from "../plugins/backgrounds/places/Places";
import { defaultData as spotifyDefaults } from "../plugins/backgrounds/spotify/SpotifyBackground";
import { defaultData as timeDefaults } from "../plugins/widgets/time/types";
import { defaultTheme } from "../theme/theme";
import { MEMORY_KEY, Snapshot, UNDO_KEY, matchingRecipe } from "./scenes";
import { applyRecipe, capture, write } from "./sceneActions";
import {
  BUSY_SPOTS,
  Bench,
  WidgetShuffle,
  arrangeWidgets,
  defaultWidgetShuffle,
  swapWidgets,
  innerShuffle,
  pickBackground,
  shuffleData,
  shuffleRecipe,
  shuffleTheme,
} from "./shuffle";

export type ShuffleKind = "all" | "background" | "inside" | "widgets" | "look";

export const WIDGET_SHUFFLE_KEY = "data/plus-widget-shuffle" as const;
const BENCH_KEY = "data/plus-widget-bench";

const rand = Math.random;
const get = (key: string): any => DB.get(db, key as any);

const DEFAULTS: Record<string, object> = {
  "background/places": placesDefaults,
  "background/gradient": gradientDefaults,
  "background/spotify": spotifyDefaults,
};

const letterboxdSettings = () =>
  [...DB.prefix(db, "data/")].map(([, v]) => v as any).find((v) => v?.username && "requireBackdrop" in v);

/** Backgrounds that will show something without any setting up first. */
function readyBackgrounds(): string[] {
  const used = get(MEMORY_KEY) ?? {};
  const ready = ["background/places", "background/discover", "background/gradient"];
  if (letterboxdSettings()) ready.push("background/letterboxd");
  if (used["background/spotify"]) ready.push("background/spotify");
  return ready;
}

/** Change what's inside the target's background. */
function shuffleInside(target: Snapshot, changed: Set<string>) {
  const { id, key } = target.background;
  if (innerShuffle(key) !== "settings") return;
  const settings = target.data[id] ?? get(`data/${id}`) ?? DEFAULTS[key];
  target.data[id] = shuffleData(rand, key, settings);
  changed.add(id);
}

/** Maybe switch to another kind of background, then change what's inside. */
function shuffleBackground(target: Snapshot, changed: Set<string>) {
  const key = pickBackground(rand, target.background.key, readyBackgrounds());
  if (key !== target.background.key) {
    const remembered = (get(MEMORY_KEY) ?? {})[key];
    const id = remembered && get(`data/${remembered}`) !== undefined ? remembered : createId();
    const dim = key === "background/places" || key === "background/gradient";
    target.background = { id, key, display: { blur: 0, luminosity: dim ? -0.2 : 0 } };
    // A new Cinema background needs the username used before.
    if (key === "background/letterboxd" && get(`data/${id}`) === undefined)
      target.data[id] = letterboxdSettings();
    // Keep widgets clear of what the new background draws itself.
    const busy = BUSY_SPOTS[key] ?? [];
    if (target.widgets.some((w) => busy.includes(w.display.position)))
      target.widgets = arrangeWidgets(rand, target.widgets, key);
  }
  shuffleInside(target, changed);
}

/** Swap some widgets for others, remembering the ones that leave. */
function shuffleWhichWidgets(target: Snapshot) {
  const settings: WidgetShuffle = { ...defaultWidgetShuffle, ...get(WIDGET_SHUFFLE_KEY) };
  if (!settings.swap) return;
  const bench: Bench = { ...get(BENCH_KEY) };
  const next = swapWidgets(rand, target.widgets, settings, bench, createId);
  for (const w of target.widgets)
    if (!next.some((n) => n.id === w.id)) bench[w.key] = { id: w.id, display: w.display };
  DB.put(db, BENCH_KEY as any, bench as any);
  target.widgets = next;
}

function shuffleWidgets(target: Snapshot, changed: Set<string>) {
  shuffleWhichWidgets(target);
  target.widgets = arrangeWidgets(rand, target.widgets, target.background.key);
  // Now and then, a different clock face.
  const clock = target.widgets.find((w) => w.key === "widget/time");
  if (!clock) return;
  const settings = get(`data/${clock.id}`) ?? timeDefaults;
  const mode = rand() < 0.2 ? "analogue" : "digital";
  if (mode !== settings.mode) {
    target.data[clock.id] = { ...settings, mode };
    changed.add(clock.id);
  }
}

const step = () => window.dispatchEvent(new CustomEvent("plus:background", { detail: 1 }));

/**
 * Run one kind of shuffle. Everything it changes can be reverted with Undo.
 * `auto`: it's running by itself, so never swap scenes (that hides widgets).
 * `onOpen`: the page has only just loaded.
 */
export function shuffle(kind: ShuffleKind = "all", opts: { auto?: boolean; onOpen?: boolean } = {}) {
  const before = capture();
  // "Everything" may jump to another scene, or stay and only change what's inside.
  const jump = kind === "all" && !opts.auto && rand() < 0.65;
  if (jump) applyRecipe(shuffleRecipe(rand, matchingRecipe(before)));

  const start = jump ? capture() : before;
  const target: Snapshot = { ...start, data: { ...start.data }, theme: { ...defaultTheme, ...start.theme } };
  const changed = new Set<string>();

  if (kind === "inside") shuffleInside(target, changed);
  if (kind === "background") shuffleBackground(target, changed);
  if (kind === "widgets") shuffleWidgets(target, changed);
  if (kind === "look") target.theme = { ...target.theme, ...shuffleTheme(rand) };
  if (kind === "all") {
    // A new scene brings its own layout and look; only its insides are left to vary.
    if (jump) shuffleInside(target, changed);
    else {
      shuffleBackground(target, changed);
      shuffleWidgets(target, changed);
      target.theme = { ...target.theme, ...shuffleTheme(rand) };
    }
  }

  // Stories and films step forward in place; there are no settings to change.
  const sameBackground = target.background.id === before.background.id;
  const stepping = sameBackground && kind !== "widgets" && kind !== "look" && innerShuffle(target.background.key) === "next";

  const untouched = !jump && sameBackground && !changed.size && (kind === "inside" || kind === "background");
  if (!untouched) {
    const overwrite = [...changed];
    // Remember what these held, including backgrounds that weren't showing.
    for (const id of overwrite) {
      const old = get(`data/${id}`);
      if (old !== undefined && !(id in before.data)) before.data[id] = old;
    }
    DB.put(db, UNDO_KEY as any, { ...before, overwrite } as any);
    write({ ...target, overwrite });
    // On a fresh tab, don't flash the previous mix's photo before the new one.
    const { id, key } = target.background;
    if (opts.onOpen && key === "background/places" && changed.has(id) && navigator.onLine)
      DB.del(cache, id as any);
  }
  // A new tab already brings a new story or film.
  if (stepping && !opts.onOpen) step();
}
