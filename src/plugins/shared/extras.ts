import { dayDiff, localDateKey } from "./format";

export type Span = "day" | "workday" | "week" | "month" | "year";
export type Habit = { id: string; name: string; emoji: string; done: string[] };
export type MantraData = { custom: string; includeDefaults: boolean; every: "tab" | "hour" | "day" };
export type BreathPattern = { name: string; steps: [string, number][] };

export const DEFAULT_MANTRAS = [
  "Breathe. You've got this.",
  "Progress, not perfection.",
  "Do the next right thing.",
  "Small steps every day.",
  "Be where your feet are.",
  "Make it simple, but significant.",
  "Done is better than perfect.",
  "One thing at a time.",
  "Slow is smooth, smooth is fast.",
  "Choose the harder right.",
  "Stay curious.",
  "Rest is productive too.",
  "You are allowed to begin again.",
  "Focus on what you can control.",
  "Less, but better.",
];

export function mantraList(d: MantraData): string[] {
  const custom = d.custom.split("\n").map((s) => s.trim()).filter(Boolean);
  const list = [...custom, ...(d.includeDefaults || !custom.length ? DEFAULT_MANTRAS : [])];
  return list;
}

export function countdownLabel(target: Date, now: Date): { value: string; unit: string; past: boolean } {
  const days = dayDiff(now, target);
  if (days === 0) {
    const hours = Math.round((target.getTime() - now.getTime()) / 3_600_000);
    return hours > 0 ? { value: String(hours), unit: hours === 1 ? "hour" : "hours", past: false } : { value: "Today", unit: "", past: false };
  }
  const abs = Math.abs(days);
  if (abs >= 730) {
    const years = Math.round(abs / 365.25);
    return { value: String(years), unit: years === 1 ? "year" : "years", past: days < 0 };
  }
  if (abs >= 60) {
    const months = Math.round(abs / 30.44);
    return { value: String(months), unit: months === 1 ? "month" : "months", past: days < 0 };
  }
  return { value: String(abs), unit: abs === 1 ? "day" : "days", past: days < 0 };
}

/** Fraction of the given span elapsed at `now` (0..1). Weeks start on Monday. */
export function spanProgress(span: Span, now: Date, workStart = 9, workEnd = 17): number {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  let start: Date;
  let end: Date;
  switch (span) {
    case "day":
      start = new Date(y, m, d);
      end = new Date(y, m, d + 1);
      break;
    case "workday":
      start = new Date(y, m, d, workStart);
      end = new Date(y, m, d, workEnd);
      break;
    case "week": {
      const dow = (now.getDay() + 6) % 7;
      start = new Date(y, m, d - dow);
      end = new Date(y, m, d - dow + 7);
      break;
    }
    case "month":
      start = new Date(y, m, 1);
      end = new Date(y, m + 1, 1);
      break;
    case "year":
      start = new Date(y, 0, 1);
      end = new Date(y + 1, 0, 1);
      break;
  }
  return Math.min(1, Math.max(0, (now.getTime() - start.getTime()) / (end.getTime() - start.getTime())));
}

export function zoneInfo(tz: string, now: Date, hour12: boolean) {
  const time = now.toLocaleTimeString(undefined, { timeZone: tz, hour: "numeric", minute: "2-digit", hour12 });
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hour12: false }).format(now)) % 24;
  const localDay = new Date(now.toLocaleString("en-US", { timeZone: tz })).getDate();
  const dayDelta = localDay - now.getDate();
  return { time, night: hour < 6 || hour >= 20, dayDelta: Math.sign(dayDelta) };
}

/** Last N local date keys, oldest first. */
export function lastDays(now: Date, n: number): string[] {
  return Array.from({ length: n }, (_, i) => localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (n - 1 - i))));
}

/** Consecutive days completed ending today (or yesterday, if today isn't done yet). */
export function habitStreak(done: string[], now: Date): number {
  const set = new Set(done);
  let d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!set.has(localDateKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(localDateKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function toggleDay(h: Habit, day: string, keep = 120): Habit {
  const done = h.done.includes(day) ? h.done.filter((d) => d !== day) : [...h.done, day];
  return { ...h, done: done.sort().slice(-keep) };
}

export const PATTERNS: Record<string, BreathPattern> = {
  box: { name: "Box 4·4·4·4", steps: [["Breathe in", 4], ["Hold", 4], ["Breathe out", 4], ["Hold", 4]] },
  relax: { name: "4·7·8 relax", steps: [["Breathe in", 4], ["Hold", 7], ["Breathe out", 8]] },
  coherent: { name: "Coherent 5·5", steps: [["Breathe in", 5], ["Breathe out", 5]] },
};

/** Which step of the pattern is active at `t` seconds into the session. */
export function breathPhase(p: BreathPattern, t: number) {
  const total = p.steps.reduce((s, [, d]) => s + d, 0);
  let x = t % total;
  for (const [label, d] of p.steps) {
    if (x < d) return { label, remaining: Math.ceil(d - x), duration: d };
    x -= d;
  }
  return { label: p.steps[0][0], remaining: p.steps[0][1], duration: p.steps[0][1] };
}
