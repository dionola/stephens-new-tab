/**
 * Scenes: one-click layouts that swap the background, a handful of widgets,
 * the theme and the ambience together. Pure planning logic (no DB access) so
 * it can be unit tested; see sceneActions.ts for applying a plan.
 */
import type {
  BackgroundDisplay,
  BackgroundState,
  WidgetDisplay,
  WidgetPosition,
  WidgetState,
} from "../db/state";
import type { Theme } from "../theme/theme";
import { Ambience, defaultAmbience } from "./ambience";
import { defaultData as focusDefaults } from "../plugins/widgets/dailyFocus/logic";

export type Snapshot = {
  background: BackgroundState;
  widgets: WidgetState[];
  /** Plugin data by id — only used when the store no longer has it. */
  data: Record<string, unknown>;
  theme?: Partial<Theme>;
  ambience?: Partial<Ambience>;
  /** Ids whose settings are replaced by this snapshot's (so Undo can revert a shuffle). */
  overwrite?: string[];
};

export type Recipe = {
  key: string;
  name: string;
  description: string;
  /** Omit to keep whatever background is current. */
  background?: { key: string; display?: BackgroundDisplay; data?: unknown };
  widgets: {
    key: string;
    position: WidgetPosition;
    data?: unknown;
    display?: Partial<WidgetDisplay>;
    /** Only reuse an existing widget whose settings include these values. */
    require?: Record<string, unknown>;
  }[];
  theme?: Partial<Theme>;
  ambience?: Partial<Ambience>;
};

export type SavedScene = { name: string; savedAt: number; snapshot: Snapshot };

export const SCENES_KEY = "data/plus-scenes" as const;
export const UNDO_KEY = "data/plus-scene-undo" as const;
export const MEMORY_KEY = "data/plus-bg-memory" as const;

const DIM: BackgroundDisplay = { blur: 0, luminosity: -0.2 };

export const RECIPES: Recipe[] = [
  {
    key: "calm",
    name: "Calm",
    description: "A landscape and the time. Fades away when you're idle.",
    background: {
      key: "background/places",
      display: DIM,
      data: {
        topics: ["mountains", "lakes", "glaciers", "clouds-fog", "forests"],
        interval: 0,
        paused: false,
        showCredit: true,
      },
    },
    widgets: [{ key: "widget/time", position: "middleCentre" }],
    theme: { cardStyle: "clear", font: "helvetica-light" },
    ambience: { drift: true, vignette: true, idleHide: 15, nightDim: true },
  },
  {
    key: "cinema",
    name: "Cinema",
    description: "Your watchlist in cinemascope, with film grain.",
    background: {
      key: "background/letterboxd",
      display: { blur: 0, luminosity: 0 },
    },
    widgets: [
      { key: "widget/time", position: "topRight", display: { fontSize: 11 } },
      {
        key: "widget/spotify",
        position: "bottomRight",
        data: { style: "caption", hideWhenIdle: true, showControls: true, showProgress: true },
        require: { style: "caption" },
      },
    ],
    theme: {
      cardStyle: "solid",
      font: "serif",
      accent: "#00e054",
      corners: "soft",
    },
    ambience: { letterbox: true, grain: true, vignette: true, idleHide: 10 },
  },
  {
    key: "listening",
    name: "Listening",
    description: "The song, centred over a photo of the artist. Time and focus tucked bottom left.",
    background: {
      key: "background/spotify",
      display: { blur: 0, luminosity: 0 },
      data: { layout: "caption", showControls: true, photo: "artist" },
    },
    widgets: [
      { key: "widget/time", position: "bottomLeft", display: { fontSize: 9 } },
      {
        key: "widget/daily-focus",
        position: "bottomLeft",
        display: { fontSize: 13 },
        data: { ...focusDefaults, caption: false },
      },
    ],
    theme: { cardStyle: "clear" },
    ambience: { vignette: true, idleHide: 15 },
  },
  {
    key: "wander",
    name: "Wander",
    description: "A new story every tab. No widgets at all.",
    background: {
      key: "background/discover",
      display: { blur: 0, luminosity: 0 },
    },
    widgets: [],
    theme: { cardStyle: "glass" },
    ambience: { idleHide: 30 },
  },
  {
    key: "deep-work",
    name: "Deep work",
    description: "Today's focus and a timer, on your current background.",
    widgets: [
      { key: "widget/daily-focus", position: "middleCentre" },
      { key: "widget/pomodoro", position: "bottomCentre" },
    ],
    theme: { cardStyle: "clear" },
    ambience: { vignette: true },
  },
  {
    key: "evening",
    name: "Evening",
    description: "Night cities and auroras, gently dimmed.",
    background: {
      key: "background/places",
      display: DIM,
      data: {
        topics: ["cities-at-night", "aurora", "night-sky", "sunsets"],
        interval: 0,
        paused: false,
        showCredit: true,
      },
    },
    widgets: [{ key: "widget/time", position: "bottomLeft" }],
    theme: { cardStyle: "clear", font: "quicksand" },
    ambience: {
      drift: true,
      grain: true,
      vignette: true,
      nightDim: true,
      idleHide: 15,
    },
  },
];

export const recipeByKey = (key: string) => RECIPES.find((r) => r.key === key);

/**
 * Work out the target state for a recipe. Reuses the ids (and so the saved
 * settings) of widgets/backgrounds the user already has, so e.g. a Letterboxd
 * username or a to-do list survives switching scenes back and forth.
 */
export function planScene(
  current: Snapshot,
  recipe: Recipe,
  opts: {
    memory: Record<string, string>;
    hasData: (id: string) => boolean;
    newId: () => string;
  },
): Snapshot {
  const data: Record<string, unknown> = {};

  let background = current.background;
  if (recipe.background && recipe.background.key !== current.background.key) {
    const remembered = opts.memory[recipe.background.key];
    const id =
      remembered && opts.hasData(remembered) ? remembered : opts.newId();
    background = {
      id,
      key: recipe.background.key,
      display: { ...DIM, ...recipe.background.display },
    };
    if (recipe.background.data !== undefined) data[id] = recipe.background.data;
  }

  const unused = [...current.widgets];
  const widgets = recipe.widgets.map((w, order) => {
    const i = unused.findIndex(
      (u) =>
        u.key === w.key &&
        Object.entries(w.require ?? {}).every(([k, v]) => (current.data[u.id] as any)?.[k] === v),
    );
    if (i >= 0) {
      const [existing] = unused.splice(i, 1);
      return {
        ...existing,
        order,
        display: { ...existing.display, ...w.display, position: w.position },
      };
    }
    const id = opts.newId();
    if (w.data !== undefined) data[id] = w.data;
    return {
      id,
      key: w.key,
      order,
      display: { ...w.display, position: w.position },
    } as WidgetState;
  });

  return {
    background,
    widgets,
    data,
    theme: { ...current.theme, ...recipe.theme },
    ambience: { ...defaultAmbience, ...recipe.ambience },
  };
}

/** Ids of widgets present now but not in the target (to be hidden, not deleted). */
export const removedWidgets = (current: Snapshot, target: Snapshot) =>
  current.widgets
    .filter((w) => !target.widgets.some((t) => t.id === w.id))
    .map((w) => w.id);

/** Which recipe (if any) the current layout matches, for highlighting. */
export function matchingRecipe(current: Snapshot): string | null {
  const keys = current.widgets
    .map((w) => w.key)
    .sort()
    .join(",");
  const match = RECIPES.find(
    (r) =>
      (!r.background || r.background.key === current.background.key) &&
      r.widgets
        .map((w) => w.key)
        .sort()
        .join(",") === keys &&
      Object.entries({ ...defaultAmbience, ...r.ambience }).every(
        ([k, v]) =>
          (({ ...defaultAmbience, ...current.ambience }) as any)[k] === v,
      ),
  );
  return match?.key ?? null;
}

export const sceneName = (name: string) => name.trim().slice(0, 40);
