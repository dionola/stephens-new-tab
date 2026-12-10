import { breathPhase, countdownLabel, habitStreak, lastDays, mantraList, PATTERNS, spanProgress, toggleDay, DEFAULT_MANTRAS } from "./extras";

describe("countdowns", () => {
  const now = new Date(2026, 11, 10, 9);
  it("counts days, hours and months", () => {
    expect(countdownLabel(new Date(2026, 11, 24), now)).toEqual({ value: "14", unit: "days", past: false });
    expect(countdownLabel(new Date(2026, 11, 11), now)).toEqual({ value: "1", unit: "day", past: false });
    expect(countdownLabel(new Date(2027, 5, 1), now).unit).toBe("months");
    expect(countdownLabel(new Date(2099, 3, 1), now)).toEqual({ value: "72", unit: "years", past: false });
    expect(countdownLabel(new Date(2026, 11, 1), now)).toEqual({ value: "9", unit: "days", past: true });
  });
});

describe("percent clock", () => {
  it("computes elapsed fractions", () => {
    expect(spanProgress("day", new Date(2026, 11, 10, 12))).toBeCloseTo(0.5);
    expect(spanProgress("workday", new Date(2026, 11, 10, 13), 9, 17)).toBeCloseTo(0.5);
    expect(spanProgress("workday", new Date(2026, 11, 10, 20), 9, 17)).toBe(1);
    expect(spanProgress("week", new Date(2026, 11, 7, 0))).toBe(0); // Monday
    expect(spanProgress("year", new Date(2026, 0, 1))).toBe(0);
  });
});

describe("habits", () => {
  const now = new Date(2026, 11, 10, 18);
  it("lists the last N days oldest first", () => {
    expect(lastDays(now, 3)).toEqual(["2026-12-08", "2026-12-09", "2026-12-10"]);
  });
  it("counts streaks ending today or yesterday", () => {
    expect(habitStreak(["2026-12-08", "2026-12-09", "2026-12-10"], now)).toBe(3);
    expect(habitStreak(["2026-12-08", "2026-12-09"], now)).toBe(2);
    expect(habitStreak(["2026-12-07"], now)).toBe(0);
  });
  it("toggles a day on and off", () => {
    const h = { id: "x", name: "Read", emoji: "📖", done: [] as string[] };
    const on = toggleDay(h, "2026-12-10");
    expect(on.done).toEqual(["2026-12-10"]);
    expect(toggleDay(on, "2026-12-10").done).toEqual([]);
  });
});

describe("mantras and breathing", () => {
  it("combines custom mantras with defaults", () => {
    expect(mantraList({ custom: "Mine\n\n", includeDefaults: false, every: "day" })).toEqual(["Mine"]);
    expect(mantraList({ custom: "", includeDefaults: false, every: "day" })).toEqual(DEFAULT_MANTRAS);
  });
  it("walks through a breathing pattern", () => {
    expect(breathPhase(PATTERNS.box, 0).label).toBe("Breathe in");
    expect(breathPhase(PATTERNS.box, 5).label).toBe("Hold");
    expect(breathPhase(PATTERNS.box, 9).label).toBe("Breathe out");
    expect(breathPhase(PATTERNS.box, 16).label).toBe("Breathe in");
    expect(breathPhase(PATTERNS.relax, 4.5).remaining).toBe(7);
  });
});
