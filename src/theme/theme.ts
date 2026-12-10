export type CardStyle = "glass" | "clear" | "solid" | "outline";

export type Theme = {
  cardStyle: CardStyle;
  accent: string;
  font: string; // key of FONTS
  photoMatch: boolean;
  corners: "round" | "soft" | "square";
  textShadow: boolean;
};

export const defaultTheme: Theme = {
  cardStyle: "glass",
  accent: "#f5c26b",
  font: "system",
  photoMatch: false,
  corners: "round",
  textShadow: true,
};

export const FONTS: { key: string; name: string; stack: string }[] = [
  { key: "system", name: "System (SF Pro)", stack: '-apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", sans-serif' },
  { key: "quicksand", name: "Quicksand (Mond)", stack: '"Quicksand", "Avenir Next", sans-serif' },
  { key: "futura", name: "Futura (Simple Clean)", stack: 'Futura, "Futura PT", "Century Gothic", sans-serif' },
  { key: "avenir", name: "Avenir Next", stack: '"Avenir Next", Avenir, "Segoe UI", sans-serif' },
  { key: "helvetica-light", name: "Helvetica Neue Light", stack: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { key: "antipasto", name: "Antipasto (Elegant Clock)", stack: 'Antipasto, "Antipasto ExtraLight", "Helvetica Neue", sans-serif' },
  { key: "serif", name: "Iowan Old Style (serif)", stack: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif' },
  { key: "didot", name: "Didot (fashion serif)", stack: 'Didot, "Bodoni 72", "Bodoni MT", serif' },
  { key: "mono", name: "SF Mono", stack: '"SF Mono", ui-monospace, Menlo, monospace' },
];

export const ACCENTS = ["#f5c26b", "#fa7e00", "#ff7a6b", "#e88fb5", "#b49cff", "#7ab6ff", "#6bd4b0", "#a8d672", "#ffffff"];

export const fontStack = (key: string) => (FONTS.find((f) => f.key === key) ?? FONTS[0]).stack;

/**
 * Pick an accent colour from image pixel data: the most common vivid hue,
 * lightened so it reads on dark glass. Exported for unit tests.
 */
export function dominantAccent(pixels: Uint8ClampedArray): string | null {
  const bins = new Array(36).fill(0);
  const sums = new Array(36).fill(0).map(() => [0, 0]);
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i] / 255;
    const g = pixels[i + 1] / 255;
    const b = pixels[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    if (d < 0.12 || max < 0.18) continue; // skip greys and near-black
    let h = 0;
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    const s = d / (1 - Math.abs(max + min - 1) || 1);
    const weight = s * max;
    const bin = Math.floor(h / 10);
    bins[bin] += weight;
    sums[bin][0] += h * weight;
    sums[bin][1] += weight;
  }
  let best = -1;
  bins.forEach((v, i) => {
    if (v > 0 && (best === -1 || v > bins[best])) best = i;
  });
  if (best === -1 || bins[best] < 1) return null;
  const hue = Math.round(sums[best][0] / sums[best][1]);
  return `hsl(${hue}, 75%, 68%)`;
}
