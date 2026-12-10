import { ACCENTS } from "../theme/theme";
import { RECIPES } from "./scenes";
import {
  SHUFFLE_FONTS,
  arrangeWidgets,
  defaultWidgetShuffle,
  swapWidgets,
  innerShuffle,
  pickBackground,
  shuffleData,
  shuffleRecipe,
  topicMix,
} from "./shuffle";
import { TOPIC_GROUPS } from "../plugins/backgrounds/places/topics";

const seq = (...xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};

describe("shuffleRecipe", () => {
  it("picks a scene other than the current one, with a random look", () => {
    for (let s = 0; s < 50; s++) {
      const rand = seq(Math.random(), Math.random(), Math.random(), Math.random(), Math.random());
      const r = shuffleRecipe(rand, "calm");
      expect(r.key).not.toBe("calm");
      expect(RECIPES.some((x) => x.key === r.key)).toBe(true);
      expect(ACCENTS).toContain(r.theme!.accent);
      expect(SHUFFLE_FONTS).toContain(r.theme!.font);
    }
  });
  it("is deterministic for a given random source and keeps the scene's own mood", () => {
    const a = shuffleRecipe(seq(0, 0.5, 0.2, 0.9, 0.1, 0.7));
    const b = shuffleRecipe(seq(0, 0.5, 0.2, 0.9, 0.1, 0.7));
    expect(a).toEqual(b);
    expect(a.key).toBe(RECIPES[0].key);
    expect(a.ambience).toMatchObject(RECIPES[0].ambience!);
    expect(SHUFFLE_FONTS).not.toContain("antipasto");
  });
  it("handles rand() returning 1", () => {
    expect(() => shuffleRecipe(() => 0.9999999)).not.toThrow();
  });
});

describe("shuffling inside a background", () => {
  it("mixes topics from one category and leaves your own picks alone", () => {
    for (let i = 0; i < 50; i++) {
      const mix = topicMix(Math.random, ["mountains"]);
      const group = TOPIC_GROUPS.find((g) => g.topics.some((t) => t.key === mix[0]))!;
      expect(group.name).not.toBe("Nature");
      expect(mix.every((k) => group.topics.some((t) => t.key === k))).toBe(true);
      expect(new Set(mix).size).toBe(mix.length);
    }
    const data = shuffleData(Math.random, "background/places", { topics: ["lakes"] }) as any;
    expect(data.topics).toEqual(["lakes"]);
    expect(data.mix.length).toBeGreaterThan(0);
  });
  it("makes valid gradient colours and a different song layout", () => {
    for (let i = 0; i < 50; i++) {
      const g = shuffleData(Math.random, "background/gradient", {}) as any;
      expect(g.type).toBe("linear-gradient");
      expect(g.from).toMatch(/^#[0-9a-f]{6}$/);
      expect(g.to).toMatch(/^#[0-9a-f]{6}$/);
      const s = shuffleData(Math.random, "background/spotify", { layout: "caption" }) as any;
      expect(s.layout).not.toBe("caption");
    }
    expect(innerShuffle("background/discover")).toBe("next");
    expect(innerShuffle("background/image")).toBeNull();
  });
  it("may keep the current kind, but not one with nothing to vary", () => {
    const ready = ["background/places", "background/gradient"];
    const seen = new Set(Array.from({ length: 200 }, () => pickBackground(Math.random, "background/places", ready)));
    expect([...seen].sort()).toEqual(["background/gradient", "background/places"]);
    for (let i = 0; i < 50; i++)
      expect(ready).toContain(pickBackground(Math.random, "background/image", ready));
  });
});

describe("arrangeWidgets", () => {
  const widgets = [
    { id: "a", key: "widget/notes", order: 0, display: { position: "topLeft" as const } },
    { id: "b", key: "widget/time", order: 1, display: { position: "middleCentre" as const } },
  ];
  it("moves the clock, keeps every widget and avoids the background's own content", () => {
    for (let i = 0; i < 100; i++) {
      const out = arrangeWidgets(Math.random, widgets, "background/spotify");
      expect(out.map((w) => w.id)).toEqual(["a", "b"]);
      expect(out.map((w) => w.display.position)).not.toContain("middleCentre");
      expect((out[1].display as any).fontSize).toBeGreaterThan(0);
    }
    expect(arrangeWidgets(Math.random, [], "background/places")).toEqual([]);
  });
});

describe("swapWidgets", () => {
  const w = (id: string, key: string) => ({ id, key, order: 0, display: { position: "middleCentre" as const } });
  const mine = [w("clock", "widget/time"), w("list", "widget/todo"), w("q", "widget/quote")];
  let n = 0;
  const newId = () => `new${n++}`;

  it("keeps everything outside the pool and brings in something else", () => {
    for (let i = 0; i < 100; i++) {
      const out = swapWidgets(Math.random, mine, defaultWidgetShuffle, {}, newId);
      const ids = out.map((x) => x.id);
      expect(ids).toEqual(expect.arrayContaining(["clock", "list"]));
      expect(ids).not.toContain("q");
      expect(out.length - 2).toBeGreaterThanOrEqual(1);
      expect(out.length - 2).toBeLessThanOrEqual(2);
      expect(out.map((x) => x.order)).toEqual(out.map((_, k) => k));
    }
  });
  it("returns a swapped-out widget with its old id and look", () => {
    const bench = { "widget/mantra": { id: "old", display: { position: "topLeft" as const, fontSize: 30 } } };
    const out = swapWidgets(() => 0, mine, { swap: true, max: 1, pool: ["widget/quote", "widget/mantra"] }, bench, newId);
    expect(out[2]).toMatchObject({ id: "old", key: "widget/mantra", display: { fontSize: 30 } });
  });
  it("does nothing with an empty pool", () => {
    expect(swapWidgets(Math.random, mine, { swap: true, max: 2, pool: [] }, {}, newId)).toBe(mine);
  });
});

describe("controls", () => {
  const w = (id: string, key: string, position: "middleCentre" | "bottomCentre") => ({ id, key, order: 0, display: { position } });
  const widgets = [w("c", "widget/time", "middleCentre"), w("f", "widget/focus-mode", "bottomCentre")];

  it("are never moved or swapped, even if listed", () => {
    for (let i = 0; i < 100; i++) {
      expect(arrangeWidgets(Math.random, widgets, "background/places")[1]).toEqual(widgets[1]);
      const out = swapWidgets(Math.random, widgets, { swap: true, max: 3, pool: ["widget/pomodoro", "widget/quote"] }, {}, () => "n");
      expect(out.map((x) => x.key)).toContain("widget/focus-mode");
      expect(out.map((x) => x.key)).not.toContain("widget/pomodoro");
    }
  });
});
