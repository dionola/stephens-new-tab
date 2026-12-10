/**
 * How often to shuffle by itself, optionally differently away from home.
 * Pure decisions only; AutoShuffle.tsx runs them.
 */
import type { ShuffleKind } from "./shuffleActions";

export type Unit = "seconds" | "minutes" | "hours";
export type Frequency = {
  mode: "off" | "tab" | "every" | "daily";
  every: number;
  unit: Unit;
};
export type AutoShuffle = Frequency & {
  what: ShuffleKind;
  /** Network id of home. When set, `away` applies on any other network. */
  home?: string;
  away?: Frequency;
};

export const AUTO_KEY = "data/plus-auto-shuffle" as const;
export const LAST_KEY = "data/plus-auto-shuffle-last" as const;

export const defaultFrequency: Frequency = { mode: "off", every: 5, unit: "minutes" };
export const defaultAuto: AutoShuffle = { ...defaultFrequency, what: "inside" };

const UNIT_MS: Record<Unit, number> = { seconds: 1000, minutes: 60_000, hours: 3_600_000 };

/** At least 5 seconds, so a typo can't make the page strobe. */
export const intervalMs = (f: Frequency) => Math.max(5000, (f.every || 0) * UNIT_MS[f.unit]);

/** Which frequency applies on this network (null: offline or unknown, so away). */
export const frequencyFor = (auto: AutoShuffle, network: string | null): Frequency =>
  auto.home && network !== auto.home ? auto.away ?? defaultFrequency : auto;

export function isDue(f: Frequency, last: number, now: number, onOpen: boolean): boolean {
  switch (f.mode) {
    case "tab":
      return onOpen;
    case "every":
      return now - last >= intervalMs(f);
    case "daily":
      return new Date(last).toDateString() !== new Date(now).toDateString();
    default:
      return false;
  }
}

export function describeFrequency(f: Frequency): string {
  if (f.mode === "tab") return "every new tab";
  if (f.mode === "daily") return "once a day";
  if (f.mode === "every") return `every ${f.every} ${f.every === 1 ? f.unit.slice(0, -1) : f.unit}`;
  return "off";
}
