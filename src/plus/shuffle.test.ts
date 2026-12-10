import { ACCENTS } from "../theme/theme";
import { RECIPES } from "./scenes";
import { SHUFFLE_FONTS, shuffleRecipe } from "./shuffle";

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
