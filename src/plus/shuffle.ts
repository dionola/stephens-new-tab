/**
 * Shuffle: a random scene with a random look. Pure (takes the random source)
 * so it's testable; applying goes through applyRecipe, so Undo works.
 */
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

export function shuffleRecipe(rand: Rand, avoid: string | null = null): Recipe {
  const pool = RECIPES.filter((r) => r.key !== avoid);
  const base = pick(rand, pool);
  const theme: Partial<Theme> = {
    ...base.theme,
    font: pick(rand, SHUFFLE_FONTS),
    accent: pick(rand, ACCENTS),
    cardStyle: base.theme?.cardStyle ?? pick(rand, CARD_STYLES),
    corners: pick(rand, ["round", "soft", "square"] as const),
    photoMatch: rand() < 0.3,
  };
  const ambience: Partial<Ambience> = {
    ...base.ambience,
    drift: base.ambience?.drift ?? rand() < 0.5,
    vignette: base.ambience?.vignette ?? rand() < 0.6,
  };
  return { ...base, key: base.key, theme, ambience };
}
