/**
 * Ambience: background-first touches that sit between the wallpaper and the
 * widgets. Pure helpers only (no React, no sass) so they can be unit tested.
 */
export type Ambience = {
  /** Fade widgets + overlay after this many idle seconds (0 = never). */
  idleHide: number;
  /** Slow Ken Burns drift on the background photo. */
  drift: boolean;
  /** Animated film grain. */
  grain: boolean;
  /** Soft darkened corners. */
  vignette: boolean;
  /** Cinemascope bars (2.39:1). */
  letterbox: boolean;
  /** Gently dim the wallpaper late at night. */
  nightDim: boolean;
};

export const AMBIENCE_KEY = "data/plus-ambience" as const;

export const defaultAmbience: Ambience = {
  idleHide: 0,
  drift: false,
  grain: false,
  vignette: false,
  letterbox: false,
  nightDim: false,
};

export const IDLE_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "Never" },
  { value: 5, label: "After 5 seconds" },
  { value: 15, label: "After 15 seconds" },
  { value: 30, label: "After 30 seconds" },
  { value: 60, label: "After a minute" },
];

export const withDefaults = (stored: unknown): Ambience => ({
  ...defaultAmbience,
  ...(stored && typeof stored === "object"
    ? (stored as Partial<Ambience>)
    : {}),
});

/**
 * How much to darken the wallpaper (0–0.35) for a time of day. Ramps in from
 * 20:00, holds from 22:00 to 05:00, ramps out by 07:00.
 */
export function nightDimAmount(date: Date): number {
  const h = date.getHours() + date.getMinutes() / 60;
  const MAX = 0.35;
  if (h >= 22 || h < 5) return MAX;
  if (h >= 20) return round(((h - 20) / 2) * MAX);
  if (h < 7) return round(((7 - h) / 2) * MAX);
  return 0;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Class names for the dashboard root. */
export function ambienceClasses(a: Ambience, idle: boolean): string {
  return [
    a.drift && "plus-drift",
    a.letterbox && "plus-letterbox",
    idle && a.idleHide > 0 && "plus-idle",
  ]
    .filter(Boolean)
    .join(" ");
}

/** True if any visual layer needs rendering. */
export const hasLayers = (a: Ambience) => a.grain || a.vignette || a.nightDim;
