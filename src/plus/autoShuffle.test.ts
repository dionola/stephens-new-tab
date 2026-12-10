import { AutoShuffle, defaultAuto, describeFrequency, frequencyFor, intervalMs, isDue } from "./autoShuffle";

const f = (mode: AutoShuffle["mode"], every = 5, unit: AutoShuffle["unit"] = "minutes") => ({ mode, every, unit });
const noon = new Date(2026, 5, 10, 12).getTime();

describe("auto shuffle", () => {
  it("is off by default", () => {
    expect(isDue(defaultAuto, 0, noon, true)).toBe(false);
  });
  it("runs once per new tab, never on a timer", () => {
    expect(isDue(f("tab"), noon, noon, true)).toBe(true);
    expect(isDue(f("tab"), 0, noon, false)).toBe(false);
  });
  it("waits the whole interval, and at least 5 seconds", () => {
    expect(isDue(f("every", 30, "seconds"), noon - 29_000, noon, false)).toBe(false);
    expect(isDue(f("every", 30, "seconds"), noon - 30_000, noon, true)).toBe(true);
    expect(intervalMs(f("every", 0, "seconds"))).toBe(5000);
  });
  it("runs once per calendar day", () => {
    expect(isDue(f("daily"), noon - 3_600_000, noon, true)).toBe(false);
    expect(isDue(f("daily"), noon - 86_400_000, noon, false)).toBe(true);
  });
  it("uses the away frequency on any other network, or none", () => {
    const auto: AutoShuffle = { ...defaultAuto, mode: "tab", home: "abc", away: f("daily") };
    expect(frequencyFor(auto, "abc").mode).toBe("tab");
    expect(frequencyFor(auto, "other").mode).toBe("daily");
    expect(frequencyFor(auto, null).mode).toBe("daily");
    expect(frequencyFor({ ...auto, away: undefined }, null).mode).toBe("off");
    expect(frequencyFor({ ...auto, home: undefined }, null).mode).toBe("tab");
  });
  it("describes a frequency", () => {
    expect(describeFrequency(f("every", 1, "hours"))).toBe("every 1 hour");
    expect(describeFrequency(f("every", 10, "seconds"))).toBe("every 10 seconds");
    expect(describeFrequency(f("off"))).toBe("off");
  });
});
