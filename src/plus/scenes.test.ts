import {
  RECIPES,
  Snapshot,
  matchingRecipe,
  planScene,
  recipeByKey,
  removedWidgets,
} from "./scenes";

const current: Snapshot = {
  background: {
    id: "bg-lb",
    key: "background/letterboxd",
    display: { blur: 0, luminosity: 0 },
  },
  widgets: [
    {
      id: "w-time",
      key: "widget/time",
      order: 0,
      display: { position: "middleCentre", fontSize: 40 },
    },
    {
      id: "w-todo",
      key: "widget/todo",
      order: 1,
      display: { position: "bottomRight" },
    },
  ],
  data: {},
  theme: { accent: "#ff0000" },
};

let n = 0;
const opts = (memory: Record<string, string> = {}, have: string[] = []) => ({
  memory,
  hasData: (id: string) => have.includes(id),
  newId: () => `new-${++n}`,
});

describe("scenes", () => {
  beforeEach(() => (n = 0));

  it("reuses existing widgets (keeping their settings) and drops the rest", () => {
    const target = planScene(current, recipeByKey("calm")!, opts());
    expect(target.widgets).toEqual([
      {
        id: "w-time",
        key: "widget/time",
        order: 0,
        display: { position: "middleCentre", fontSize: 40 },
      },
    ]);
    expect(removedWidgets(current, target)).toEqual(["w-todo"]);
  });

  it("creates a new background with the recipe's data", () => {
    const target = planScene(current, recipeByKey("calm")!, opts());
    expect(target.background).toMatchObject({
      id: "new-1",
      key: "background/places",
    });
    expect((target.data["new-1"] as any).topics).toContain("mountains");
  });

  it("returns to a remembered background so its settings come back", () => {
    const calm = {
      ...current,
      background: { id: "bg-places", key: "background/places", display: {} },
    };
    const target = planScene(
      calm,
      recipeByKey("cinema")!,
      opts({ "background/letterboxd": "bg-lb" }, ["bg-lb"]),
    );
    expect(target.background.id).toBe("bg-lb");
    expect(Object.keys(target.data)).not.toContain("bg-lb");
  });

  it("ignores a remembered id whose data is gone", () => {
    const calm = {
      ...current,
      background: { id: "bg-places", key: "background/places", display: {} },
    };
    const target = planScene(
      calm,
      recipeByKey("cinema")!,
      opts({ "background/letterboxd": "gone" }),
    );
    expect(target.background.id).toBe("new-1");
  });

  it("keeps the current background when the recipe has none", () => {
    const target = planScene(current, recipeByKey("deep-work")!, opts());
    expect(target.background).toBe(current.background);
    expect(target.widgets.map((w) => w.display.position)).toEqual([
      "middleCentre",
      "bottomCentre",
    ]);
  });

  it("merges the theme but resets ambience to the recipe's", () => {
    const target = planScene(
      { ...current, ambience: { grain: true } },
      recipeByKey("wander")!,
      opts(),
    );
    expect(target.theme).toEqual({ accent: "#ff0000", cardStyle: "glass" });
    expect(target.ambience?.grain).toBe(false);
    expect(target.ambience?.idleHide).toBe(30);
  });

  it("recognises the layout a recipe produces", () => {
    for (const r of RECIPES) {
      const target = planScene(current, r, opts());
      expect(matchingRecipe(target)).toBe(r.key);
    }
    expect(matchingRecipe(current)).toBeNull();
  });

  it("only reuses a widget whose settings match what the scene needs", () => {
    const withCard: Snapshot = {
      ...current,
      widgets: [...current.widgets, { id: "w-spot", key: "widget/spotify", order: 2, display: { position: "topLeft" } }],
      data: { "w-spot": { style: "card" } },
    };
    const target = planScene(withCard, recipeByKey("cinema")!, opts());
    const spot = target.widgets.find((w) => w.key === "widget/spotify")!;
    expect(spot.id).toBe("new-1");
    expect((target.data["new-1"] as any).style).toBe("caption");
    expect(removedWidgets(withCard, target)).toContain("w-spot");

    const withCaption = { ...withCard, data: { "w-spot": { style: "caption" } } };
    expect(planScene(withCaption, recipeByKey("cinema")!, opts()).widgets.find((w) => w.key === "widget/spotify")!.id).toBe("w-spot");
  });
});
