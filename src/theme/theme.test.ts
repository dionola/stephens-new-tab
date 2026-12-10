import { dominantAccent, fontStack, FONTS } from "./theme";

const pixels = (...rgb: [number, number, number][]) => new Uint8ClampedArray(rgb.flatMap(([r, g, b]) => [r, g, b, 255]));
const repeat = (n: number, c: [number, number, number]) => Array.from({ length: n }, () => c);

describe("theme", () => {
  it("picks the dominant vivid hue, ignoring greys", () => {
    const img = pixels(...repeat(50, [128, 128, 128]), ...repeat(20, [20, 60, 220]), ...repeat(5, [230, 40, 30]));
    const hue = Number(/hsl\((\d+)/.exec(dominantAccent(img)!)![1]);
    expect(hue).toBeGreaterThan(215);
    expect(hue).toBeLessThan(235);
  });

  it("returns null for a monochrome image", () => {
    expect(dominantAccent(pixels(...repeat(100, [200, 200, 200]), ...repeat(100, [5, 5, 5])))).toBeNull();
  });

  it("falls back to the first font stack", () => {
    expect(fontStack("does-not-exist")).toBe(FONTS[0].stack);
  });
});
