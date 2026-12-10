export type Preset = "mond" | "simple-clean" | "elegant" | "elegance" | "stacked" | "words" | "lowercase";

export type Data = {
  preset: Preset;
  hour12: boolean;
  name: string;
  showPlayer: boolean; // Mond: show Spotify under the clock
};

export const defaultData: Data = { preset: "mond", hour12: true, name: "", showPlayer: true };

export const PRESETS: { key: Preset; name: string; inspiration: string }[] = [
  { key: "mond", name: "Mond", inspiration: "Mond by HipHopium — spaced Anurati day name, Quicksand date" },
  { key: "simple-clean", name: "Simple Clean", inspiration: "Simple Clean — Futura Light greeting, time and date" },
  { key: "elegant", name: "Elegant Clock", inspiration: "Elegant Clock by twistlemon — thin time over date" },
  { key: "elegance", name: "Elegance", inspiration: "Elegance 2 — big time, divider, stacked day and date" },
  { key: "stacked", name: "Stacked", inspiration: "Vertical clocks — hours over minutes" },
  { key: "words", name: "Word Clock", inspiration: "Text clocks — the time written out" },
  { key: "lowercase", name: "Lowercase", inspiration: "Sonder-style lowercase day and time" },
];

const pad = (n: number) => String(n).padStart(2, "0");

export function hours(d: Date, hour12: boolean): string {
  const h = d.getHours();
  return hour12 ? String(h % 12 || 12) : pad(h);
}

export function clock(d: Date, hour12: boolean): string {
  return `${hours(d, hour12)}:${pad(d.getMinutes())}`;
}

export const ampm = (d: Date) => (d.getHours() < 12 ? "AM" : "PM");

/** Mond date format: "14 SEPTEMBER, 2018." (uppercased by CSS) */
export function mondDate(d: Date, locale?: string): string {
  return `${d.getDate()}  ${d.toLocaleDateString(locale, { month: "long" })},  ${d.getFullYear()}.`;
}

export function greeting(d: Date, name: string): string {
  const h = d.getHours();
  const part = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return name ? `${part}, ${name}` : part;
}

const NUMS = [
  "twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "quarter", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];

function num(n: number): string {
  if (n <= 20) return NUMS[n] === "twelve" && n === 0 ? "twelve" : NUMS[n];
  return `twenty ${NUMS[n - 20]}`;
}

/** "it's quarter past three", rounded to the nearest five minutes. */
export function timeInWords(d: Date): string {
  let m = Math.round(d.getMinutes() / 5) * 5;
  let h = d.getHours();
  if (m === 60) {
    m = 0;
    h += 1;
  }
  const hourWord = (x: number) => NUMS[x % 12 || 12];
  if (m === 0) {
    if (h % 24 === 0) return "it's midnight";
    if (h % 24 === 12) return "it's noon";
    return `it's ${hourWord(h)} o'clock`;
  }
  if (m === 30) return `it's half past ${hourWord(h)}`;
  if (m < 30) return `it's ${m === 15 ? "quarter" : num(m)} past ${hourWord(h)}`;
  const to = 60 - m;
  return `it's ${to === 15 ? "quarter" : num(to)} to ${hourWord(h + 1)}`;
}
