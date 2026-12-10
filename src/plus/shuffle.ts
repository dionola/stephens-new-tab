/**
 * Shuffle at several levels: everything, the background, only what's inside the
 * current background, the widget arrangement, or the look. Pure (takes the
 * random source) so it's testable; shuffleActions.ts applies the results.
 */
import type { WidgetPosition, WidgetState } from "../db/state";
import { TOPIC_GROUPS } from "../plugins/backgrounds/places/topics";
import { ACCENTS, FONTS, Theme } from "../theme/theme";
import { Ambience } from "./ambience";
import { RECIPES, Recipe } from "./scenes";

type Rand = () => number;
const pick = <T>(rand: Rand, xs: readonly T[]): T =>
  xs[Math.min(xs.length - 1, Math.floor(rand() * xs.length))];

/** Fonts that ship with macOS (the bundled-font ones may be missing). */
export const SHUFFLE_FONTS = FONTS.map((f) => f.key).filter(
  (k) => k !== "antipasto",
);
const CARD_STYLES: Theme["cardStyle"][] = ["clear", "clear", "glass", "solid"];

/** A random font, colour and card style. `keepCard` preserves a scene's own. */
export function shuffleTheme(rand: Rand, keepCard?: Theme["cardStyle"]): Partial<Theme> {
  return {
    font: pick(rand, SHUFFLE_FONTS),
    accent: pick(rand, ACCENTS),
    cardStyle: keepCard ?? pick(rand, CARD_STYLES),
    corners: pick(rand, ["round", "soft", "square"] as const),
    photoMatch: rand() < 0.3,
  };
}

export function shuffleRecipe(rand: Rand, avoid: string | null = null): Recipe {
  const pool = RECIPES.filter((r) => r.key !== avoid);
  const base = pick(rand, pool);
  const theme: Partial<Theme> = {
    ...base.theme,
    ...shuffleTheme(rand, base.theme?.cardStyle),
  };
  const ambience: Partial<Ambience> = {
    ...base.ambience,
    drift: base.ambience?.drift ?? rand() < 0.5,
    vignette: base.ambience?.vignette ?? rand() < 0.6,
  };
  return { ...base, key: base.key, theme, ambience };
}

/**
 * How a background varies without changing kind: by new settings, by stepping to
 * its next item, or not at all.
 */
export function innerShuffle(key: string): "settings" | "next" | null {
  if (["background/places", "background/gradient", "background/colour", "background/spotify"].includes(key))
    return "settings";
  if (["background/discover", "background/letterboxd"].includes(key)) return "next";
  return null;
}

const hex = (h: number, s: number, l: number) => {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

/** A few topics from one category, other than the one currently mixed in. */
export function topicMix(rand: Rand, previous: string[] = []): string[] {
  const groups = TOPIC_GROUPS.filter((g) => !g.topics.some((t) => previous.includes(t.key)));
  const rest = [...pick(rand, groups).topics];
  const mix: string[] = [];
  while (rest.length && mix.length < 4)
    mix.push(rest.splice(Math.floor(rand() * rest.length) % rest.length, 1)[0].key);
  return mix;
}

const LAYOUTS = ["caption", "caption-left", "left", "centered", "ambient"] as const;

/** New settings for a background whose innerShuffle is "settings". */
export function shuffleData(rand: Rand, key: string, data: any): unknown {
  switch (key) {
    // A temporary mix: the topics you picked yourself stay as they were.
    case "background/places":
      return { ...data, mix: topicMix(rand, data?.mix), paused: false };
    case "background/gradient": {
      const hue = rand() * 360;
      return {
        // Linear only: the angle isn't valid CSS in a radial gradient.
        type: "linear-gradient",
        angle: Math.floor(rand() * 360),
        from: hex(hue, 0.55, 0.45),
        to: hex((hue + 40 + rand() * 140) % 360, 0.5, 0.2),
      };
    }
    case "background/colour":
      return { ...data, colour: hex(rand() * 360, 0.35, 0.22) };
    case "background/spotify":
      return { ...data, layout: pick(rand, LAYOUTS.filter((l) => l !== data?.layout)) };
    default:
      return data;
  }
}

const WEIGHTS: Record<string, number> = {
  "background/places": 3,
  "background/discover": 2,
  "background/letterboxd": 2,
  "background/spotify": 2,
  "background/gradient": 1,
};

/**
 * Choose a background kind from those ready to use. The current kind stays in
 * the running, so a shuffle may keep it and only change what's inside.
 */
export function pickBackground(rand: Rand, current: string, ready: string[]): string {
  const keys = ready.filter((k) => k !== current);
  if (innerShuffle(current)) keys.push(current);
  return pick(rand, keys.flatMap((k) => Array<string>(WEIGHTS[k] ?? 1).fill(k)));
}

/** [main widget, everything else] */
const ARRANGEMENTS: [WidgetPosition, WidgetPosition][] = [
  ["middleCentre", "bottomCentre"],
  ["middleCentre", "bottomLeft"],
  ["bottomLeft", "bottomLeft"],
  ["bottomRight", "bottomRight"],
  ["topCentre", "bottomCentre"],
  ["topRight", "bottomLeft"],
  ["middleRight", "bottomRight"],
  ["bottomCentre", "topCentre"],
];

/** Where a background draws its own content. */
export const BUSY_SPOTS: Record<string, WidgetPosition[]> = {
  "background/spotify": ["middleCentre"],
  "background/letterboxd": ["bottomLeft", "middleLeft"],
  "background/discover": ["middleCentre", "middleLeft"],
};

/** Widgets you press or type into. Shuffle never adds, removes or moves them. */
export const CONTROL_WIDGETS = [
  "widget/focus-mode",
  "widget/pomodoro",
  "widget/breathe",
  "widget/daily-focus",
  "widget/todo",
  "widget/notes",
  "widget/habits",
  "widget/srs",
  "widget/search",
  "widget/links",
  "widget/ask-claude",
  "widget/css",
  "widget/js",
];
const isControl = (key: string) => CONTROL_WIDGETS.includes(key);

/**
 * Move the widgets into a different tidy arrangement. Nothing is added or
 * removed. The clock (or the first widget) leads and is resized to suit.
 */
export function arrangeWidgets(rand: Rand, widgets: WidgetState[], background: string): WidgetState[] {
  const lead = widgets.find((w) => w.key === "widget/time") ?? widgets.find((w) => !isControl(w.key));
  if (!lead) return widgets;
  const busy = BUSY_SPOTS[background] ?? [];
  const [main, rest] = pick(
    rand,
    ARRANGEMENTS.filter(
      ([a, b]) => a !== lead.display.position && !busy.includes(a) && !busy.includes(b),
    ),
  );
  const big = main === "middleCentre" || main === "topCentre";
  return widgets.map((w) => {
    if (isControl(w.key)) return w;
    if (w.id !== lead.id) return { ...w, display: { ...w.display, position: rest } };
    const size = w.key === "widget/time" ? { fontSize: pick(rand, big ? [28, 38, 50] : [11, 15, 20]) } : {};
    return { ...w, display: { ...w.display, ...size, position: main } };
  });
}

export type WidgetShuffle = {
  /** Change which widgets show, not only where they sit. */
  swap: boolean;
  /** Most widgets to bring in at once. */
  max: number;
  /** Widgets Shuffle may swap in and out. Anything else stays. */
  pool: string[];
};

/** By default: things to glance at that need no setting up. */
export const defaultWidgetShuffle: WidgetShuffle = {
  swap: true,
  max: 2,
  pool: [
    "widget/greeting",
    "widget/literature-clock",
    "widget/percent-clock",
    "widget/world-clocks",
    "widget/quote",
    "widget/mantra",
    "widget/joke",
    "widget/apple-calendar",
    "widget/reminders",
  ],
};

/** A widget that was swapped out: its id (so its settings return) and its look. */
export type Bench = Record<string, { id: string; display: WidgetState["display"] }>;

/** Replace the swappable widgets with others from the pool. */
export function swapWidgets(
  rand: Rand,
  widgets: WidgetState[],
  settings: WidgetShuffle,
  bench: Bench,
  newId: () => string,
): WidgetState[] {
  const { max } = settings;
  const pool = settings.pool.filter((k) => !isControl(k));
  const stay = widgets.filter((w) => !pool.includes(w.key));
  const shown = widgets.map((w) => w.key);
  let candidates = pool.filter((k) => !shown.includes(k));
  if (!candidates.length) candidates = [...pool];
  if (!candidates.length) return widgets;

  const count = Math.min(candidates.length, 1 + Math.floor(rand() * Math.max(1, max)));
  const incoming: WidgetState[] = [];
  while (incoming.length < count) {
    const [key] = candidates.splice(Math.floor(rand() * candidates.length) % candidates.length, 1);
    const old = bench[key];
    incoming.push({
      id: old && !widgets.some((w) => w.id === old.id) ? old.id : newId(),
      key,
      order: 0,
      // Literature clock passages run long; keep them small.
      display: old?.display ?? { position: "bottomCentre", fontSize: key === "widget/literature-clock" ? 11 : 16 },
    });
  }
  return [...stay, ...incoming].map((w, order) => ({ ...w, order }));
}
